"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, InvoiceStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

/**
 * Ensures the user is authorized (Admin or Manager).
 * Throws an error if not.
 */
async function checkBillingAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  
  const role = (session.user as any).role as UserRole;
  if (role !== UserRole.ADMIN && role !== UserRole.MANAGER) {
    throw new Error("Access Denied: Only Admins and Managers can manage billing.");
  }
  
  return { userId: session.user.id, role };
}

/**
 * Generate a sequential invoice number (e.g. MZ-INV-2026-0001)
 */
export async function generateInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `MZ-INV-${year}-`;
  
  const lastInvoice = await prisma.invoice.findFirst({
    where: { invoiceNumber: { startsWith: prefix } },
    orderBy: { invoiceNumber: 'desc' }
  });
  
  if (!lastInvoice) {
    return `${prefix}0001`;
  }
  
  const lastNum = parseInt(lastInvoice.invoiceNumber.replace(prefix, ''));
  if (isNaN(lastNum)) return `${prefix}0001`;
  
  const nextNum = (lastNum + 1).toString().padStart(4, '0');
  return `${prefix}${nextNum}`;
}

export type CreateInvoiceInput = {
  projectId: string;
  clientId: string;
  taskIds: string[];
  gstEnabled: boolean;
  cgstRate?: number;
  sgstRate?: number;
  dueDate?: string;
  notes?: string;
  discountAmount?: number;
  customLineItems?: { description: string; quantity: number; unitPrice: number }[];
};

export async function createInvoice(input: CreateInvoiceInput) {
  try {
    const { userId, role } = await checkBillingAuth();
    
    // 1. Calculate subtotal from tasks
    const tasks = await prisma.task.findMany({
      where: { id: { in: input.taskIds }, invoiceId: null },
      select: { id: true, price: true }
    });
    
    let subtotal = tasks.reduce((sum, t) => sum + (t.price || 0), 0);
    
    // Add custom line items to subtotal
    if (input.customLineItems?.length) {
      const customSubtotal = input.customLineItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
      subtotal += customSubtotal;
    }
    
    // Subtract discount from taxable amount
    const discountAmount = input.discountAmount || 0;
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    
    // 2. Calculate GST & Totals
    let cgstAmount = 0;
    let sgstAmount = 0;
    let totalAmount = taxableAmount;
    
    if (input.gstEnabled) {
      const cgstRate = input.cgstRate || 9;
      const sgstRate = input.sgstRate || 9;
      
      cgstAmount = (taxableAmount * cgstRate) / 100;
      sgstAmount = (taxableAmount * sgstRate) / 100;
      totalAmount = taxableAmount + cgstAmount + sgstAmount;
    }
    
    const invoiceNumber = await generateInvoiceNumber();
    
    // 3. Create invoice & link tasks inside a transaction
    const invoice = await prisma.$transaction(async (tx) => {
      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          clientId: input.clientId,
          projectId: input.projectId,
          subtotal,
          discountAmount,
          gstEnabled: input.gstEnabled,
          cgstRate: input.cgstRate || 9,
          sgstRate: input.sgstRate || 9,
          cgstAmount,
          sgstAmount,
          totalAmount,
          status: InvoiceStatus.DRAFT,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          notes: input.notes || null,
          lineItems: {
            create: input.customLineItems?.map(item => ({
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              amount: item.quantity * item.unitPrice
            })) || []
          }
        }
      });
      
      // Update tasks to link them to this invoice
      await tx.task.updateMany({
        where: { id: { in: tasks.map(t => t.id) } },
        data: { invoiceId: newInvoice.id }
      });
      
      // Audit log
      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_CREATE",
          targetId: newInvoice.id,
          details: `Created invoice ${invoiceNumber} for project ${input.projectId}. Total: ₹${totalAmount}`,
        }
      });
      
      return newInvoice;
    });
    
    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/projects/${input.projectId}`);
    
    return { success: true, message: "Invoice created successfully.", invoiceId: invoice.id };
    
  } catch (error: any) {
    console.error("CREATE_INVOICE_ERROR", error);
    return { success: false, message: error.message || "Failed to create invoice." };
  }
}

export async function getAllInvoices() {
  try {
    await checkBillingAuth();
    
    const invoices = await prisma.invoice.findMany({
      include: {
        client: { select: { name: true } },
        project: { select: { name: true } }
      },
      orderBy: { createdAt: "desc" }
    });
    
    return invoices;
  } catch (error) {
    console.error("GET_INVOICES_ERROR", error);
    return [];
  }
}

export async function getInvoiceById(id: string) {
  try {
    await checkBillingAuth();
    
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        client: true,
        project: true,
        tasks: true,
        lineItems: true
      }
    });
    
    return invoice;
  } catch (error) {
    console.error("GET_INVOICE_BY_ID_ERROR", error);
    return null;
  }
}

export async function updateInvoiceStatus(id: string, status: InvoiceStatus) {
  try {
    const { userId, role } = await checkBillingAuth();
    
    const invoice = await prisma.invoice.update({
      where: { id },
      data: {
        status,
        ...(status === InvoiceStatus.PAID ? { paidAt: new Date() } : {})
      }
    });
    
    await prisma.auditLog.create({
      data: {
        userId,
        userRole: role,
        action: "INVOICE_STATUS_UPDATE",
        targetId: id,
        details: `Updated invoice ${invoice.invoiceNumber} status to ${status}.`,
      }
    });
    
    revalidatePath(`/dashboard/billing/${id}`);
    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/projects/${invoice.projectId}`);
    
    return { success: true, message: `Invoice marked as ${status}.` };
  } catch (error: any) {
    console.error("UPDATE_INVOICE_STATUS_ERROR", error);
    return { success: false, message: error.message || "Failed to update invoice status." };
  }
}

export async function getUnbilledTasks(projectId: string) {
  try {
    await checkBillingAuth();
    const tasks = await prisma.task.findMany({
      where: {
        projectId,
        invoiceId: null,
        price: { not: null, gt: 0 }
      },
      select: {
        id: true,
        name: true,
        price: true,
        status: true,
      },
      orderBy: { createdAt: 'asc' }
    });
    return tasks;
  } catch (error) {
    console.error("GET_UNBILLED_TASKS_ERROR", error);
    return [];
  }
}

export async function getAvailableTasksForInvoice(projectId: string, invoiceId?: string) {
  try {
    await checkBillingAuth();
    const tasks = await prisma.task.findMany({
      where: {
        projectId,
        price: { not: null, gt: 0 },
        OR: [
          { invoiceId: null },
          ...(invoiceId ? [{ invoiceId }] : [])
        ]
      },
      select: {
        id: true,
        name: true,
        price: true,
        status: true,
        invoiceId: true,
      },
      orderBy: { createdAt: 'asc' }
    });
    return tasks;
  } catch (error) {
    console.error("GET_AVAILABLE_TASKS_ERROR", error);
    return [];
  }
}

export type UpdateInvoiceInput = {
  invoiceId: string;
  clientId: string;
  taskIds: string[];
  customLineItems?: { description: string; quantity: number; unitPrice: number }[];
  discountAmount?: number;
  gstEnabled: boolean;
  cgstRate?: number;
  sgstRate?: number;
  dueDate?: string;
  notes?: string;
  status?: InvoiceStatus;
};

export async function updateInvoice(input: UpdateInvoiceInput) {
  try {
    const { userId, role } = await checkBillingAuth();

    const existingInvoice = await prisma.invoice.findUnique({
      where: { id: input.invoiceId },
      include: { tasks: true, lineItems: true }
    });

    if (!existingInvoice) {
      return { success: false, message: "Invoice not found." };
    }

    // 1. Calculate subtotal from tasks
    const tasks = await prisma.task.findMany({
      where: { id: { in: input.taskIds } },
      select: { id: true, price: true }
    });

    let subtotal = tasks.reduce((sum, t) => sum + (t.price || 0), 0);

    // Add custom line items to subtotal
    if (input.customLineItems?.length) {
      const customSubtotal = input.customLineItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
      subtotal += customSubtotal;
    }

    // Subtract discount from taxable amount
    const discountAmount = input.discountAmount || 0;
    const taxableAmount = Math.max(0, subtotal - discountAmount);

    // 2. Calculate GST & Totals
    let cgstAmount = 0;
    let sgstAmount = 0;
    let totalAmount = taxableAmount;

    if (input.gstEnabled) {
      const cgstRate = input.cgstRate || 9;
      const sgstRate = input.sgstRate || 9;

      cgstAmount = (taxableAmount * cgstRate) / 100;
      sgstAmount = (taxableAmount * sgstRate) / 100;
      totalAmount = taxableAmount + cgstAmount + sgstAmount;
    }

    // Status adjustment if total changed and payment already recorded
    let newStatus = input.status || existingInvoice.status;
    const balanceDue = totalAmount - existingInvoice.amountPaid;
    if (existingInvoice.amountPaid > 0) {
      if (balanceDue <= 0) {
        newStatus = InvoiceStatus.PAID;
      } else {
        newStatus = InvoiceStatus.PARTIALLY_PAID;
      }
    }

    // 3. Update in transaction
    await prisma.$transaction(async (tx) => {
      // Disconnect removed tasks
      await tx.task.updateMany({
        where: {
          invoiceId: input.invoiceId,
          id: { notIn: input.taskIds }
        },
        data: { invoiceId: null }
      });

      // Connect selected tasks
      if (input.taskIds.length > 0) {
        await tx.task.updateMany({
          where: { id: { in: input.taskIds } },
          data: { invoiceId: input.invoiceId }
        });
      }

      // Recreate custom line items
      await tx.invoiceLineItem.deleteMany({
        where: { invoiceId: input.invoiceId }
      });

      if (input.customLineItems?.length) {
        await tx.invoiceLineItem.createMany({
          data: input.customLineItems.map(item => ({
            invoiceId: input.invoiceId,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            amount: item.quantity * item.unitPrice
          }))
        });
      }

      // Update invoice record
      await tx.invoice.update({
        where: { id: input.invoiceId },
        data: {
          clientId: input.clientId,
          subtotal,
          discountAmount,
          gstEnabled: input.gstEnabled,
          cgstRate: input.cgstRate || 9,
          sgstRate: input.sgstRate || 9,
          cgstAmount,
          sgstAmount,
          totalAmount,
          status: newStatus,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          notes: input.notes || null,
        }
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_UPDATE",
          targetId: input.invoiceId,
          details: `Updated invoice ${existingInvoice.invoiceNumber}. New total: ₹${totalAmount}`,
        }
      });
    });

    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/billing/${input.invoiceId}`);
    revalidatePath(`/dashboard/projects/${existingInvoice.projectId}`);

    return { success: true, message: "Invoice updated successfully." };
  } catch (error: any) {
    console.error("UPDATE_INVOICE_ERROR", error);
    return { success: false, message: error.message || "Failed to update invoice." };
  }
}

export async function deleteInvoice(id: string) {
  try {
    const { userId, role } = await checkBillingAuth();
    
    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) return { success: false, message: "Invoice not found." };
    
    await prisma.$transaction([
      // Disconnect tasks
      prisma.task.updateMany({
        where: { invoiceId: id },
        data: { invoiceId: null }
      }),
      // Delete invoice (line items cascade)
      prisma.invoice.delete({ where: { id } }),
      // Log
      prisma.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_DELETE",
          targetId: id,
          details: `Deleted invoice ${invoice.invoiceNumber}.`,
        }
      })
    ]);
    
    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/projects/${invoice.projectId}`);
    
    return { success: true, message: "Invoice deleted successfully." };
  } catch (error: any) {
    console.error("DELETE_INVOICE_ERROR", error);
    return { success: false, message: error.message || "Failed to delete invoice." };
  }
}

export async function recordPayment(invoiceId: string, amount: number) {
  try {
    const { userId, role } = await checkBillingAuth();
    
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) return { success: false, message: "Invoice not found." };
    
    const newAmountPaid = invoice.amountPaid + amount;
    const balanceDue = invoice.totalAmount - newAmountPaid;
    
    let newStatus = invoice.status;
    if (balanceDue <= 0) {
      newStatus = InvoiceStatus.PAID;
    } else if (newAmountPaid > 0) {
      newStatus = InvoiceStatus.PARTIALLY_PAID;
    }
    
    await prisma.$transaction([
      prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          amountPaid: newAmountPaid,
          status: newStatus,
          ...(newStatus === InvoiceStatus.PAID && !invoice.paidAt ? { paidAt: new Date() } : {})
        }
      }),
      prisma.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_PAYMENT",
          targetId: invoiceId,
          details: `Recorded payment of ₹${amount} for invoice ${invoice.invoiceNumber}. New balance: ₹${balanceDue}.`,
        }
      })
    ]);
    
    revalidatePath(`/dashboard/billing/${invoiceId}`);
    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/projects/${invoice.projectId}`);
    
    return { success: true, message: "Payment recorded successfully." };
  } catch (error: any) {
    console.error("RECORD_PAYMENT_ERROR", error);
    return { success: false, message: error.message || "Failed to record payment." };
  }
}
