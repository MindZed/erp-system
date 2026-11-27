"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, InvoiceStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { convertCurrencyToBase, parseFxRates, formatCurrency } from "@/lib/currency";
import { createInvoiceSchema, recordPaymentSchema } from "@/lib/validations/schemas";
import { invalidateDashboardCache } from "@/lib/perf-cache";

async function checkBillingAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const role = (session.user as any).role as UserRole;
  if (role !== UserRole.ADMIN && role !== UserRole.MANAGER) {
    throw new Error("Access Denied: Only Admins and Managers can manage billing.");
  }

  return { userId: session.user.id!, role };
}

/**
 * Concurrency-safe sequential invoice numbering inside a DB transaction.
 * Uses InvoiceSequence table with upsert + atomic increment, seeded from existing records if new.
 */
async function generateAtomicInvoiceNumber(tx: any): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `MZ-INV-${year}-`;

  const existingSeq = await tx.invoiceSequence.findUnique({ where: { year } });

  let nextNum: number;
  if (!existingSeq) {
    // Seed sequence safely from any existing invoices for this year
    const existingInvoices = await tx.invoice.findMany({
      where: { invoiceNumber: { startsWith: prefix } },
      select: { invoiceNumber: true },
    });
    let maxExisting = 0;
    for (const inv of existingInvoices) {
      const n = parseInt(inv.invoiceNumber.replace(prefix, ""), 10);
      if (!Number.isNaN(n) && n > maxExisting) maxExisting = n;
    }
    const created = await tx.invoiceSequence.create({
      data: { year, lastNumber: maxExisting + 1 },
    });
    nextNum = created.lastNumber;
  } else {
    const updated = await tx.invoiceSequence.update({
      where: { year },
      data: { lastNumber: { increment: 1 } },
    });
    nextNum = updated.lastNumber;
  }

  return `${prefix}${nextNum.toString().padStart(4, "0")}`;
}

export async function generateInvoiceNumber(): Promise<string> {
  return prisma.$transaction((tx) => generateAtomicInvoiceNumber(tx));
}

export type CreateInvoiceInput = {
  projectId: string;
  clientId: string;
  taskIds: string[];
  currency?: string;
  exchangeRateToBase?: number;
  taxType?: "CGST_SGST" | "IGST" | "NONE";
  gstEnabled: boolean;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  dueDate?: string;
  notes?: string;
  discountAmount?: number;
  customLineItems?: { description: string; quantity: number; unitPrice: number }[];
};

export async function createInvoice(input: CreateInvoiceInput) {
  try {
    const { userId, role } = await checkBillingAuth();

    const parsed = createInvoiceSchema.safeParse({
      ...input,
      currency: input.currency || "INR",
      taxType: input.taxType || (input.gstEnabled ? "CGST_SGST" : "NONE"),
    });

    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message || "Invalid invoice input." };
    }

    const data = parsed.data;

    const tasks = await prisma.task.findMany({
      where: { id: { in: data.taskIds }, invoiceId: null, isArchived: false },
      select: { id: true, price: true },
    });

    let subtotal = tasks.reduce((sum, t) => sum + (t.price || 0), 0);

    if (data.customLineItems?.length) {
      subtotal += data.customLineItems.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0
      );
    }

    const discountAmount = data.discountAmount || 0;
    const taxableAmount = Math.max(0, subtotal - discountAmount);

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;
    const cgstRate = data.cgstRate ?? 9;
    const sgstRate = data.sgstRate ?? 9;
    const igstRate = data.igstRate ?? 18;

    const effectiveTaxType = data.gstEnabled ? data.taxType : "NONE";

    if (effectiveTaxType === "CGST_SGST") {
      cgstAmount = Number(((taxableAmount * cgstRate) / 100).toFixed(2));
      sgstAmount = Number(((taxableAmount * sgstRate) / 100).toFixed(2));
    } else if (effectiveTaxType === "IGST") {
      igstAmount = Number(((taxableAmount * igstRate) / 100).toFixed(2));
    }

    const totalAmount = Number((taxableAmount + cgstAmount + sgstAmount + igstAmount).toFixed(2));

    const settings = await prisma.agencySettings.findFirst();
    const fxRates = parseFxRates(settings?.fxRates);
    const { exchangeRateToBase, baseAmount } = convertCurrencyToBase(
      totalAmount,
      data.currency,
      fxRates,
      data.exchangeRateToBase
    );

    const invoice = await prisma.$transaction(async (tx) => {
      const invoiceNumber = await generateAtomicInvoiceNumber(tx);

      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          clientId: data.clientId,
          projectId: data.projectId,
          currency: data.currency,
          exchangeRateToBase,
          baseTotalAmount: baseAmount,
          subtotal,
          discountAmount,
          taxType: effectiveTaxType,
          gstEnabled: effectiveTaxType !== "NONE",
          cgstRate,
          sgstRate,
          igstRate,
          cgstAmount,
          sgstAmount,
          igstAmount,
          totalAmount,
          status: InvoiceStatus.DRAFT,
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          notes: data.notes || null,
          lineItems: {
            create:
              data.customLineItems?.map((item) => ({
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                amount: Number((item.quantity * item.unitPrice).toFixed(2)),
              })) || [],
          },
        },
      });

      if (tasks.length > 0) {
        await tx.task.updateMany({
          where: { id: { in: tasks.map((t) => t.id) } },
          data: { invoiceId: newInvoice.id },
        });
      }

      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_CREATE",
          targetId: newInvoice.id,
          details: `Created invoice ${invoiceNumber} (${formatCurrency(totalAmount, data.currency)}).`,
        },
      });

      return newInvoice;
    });

    invalidateDashboardCache();
    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/projects/${data.projectId}`);

    return { success: true, message: "Invoice created successfully.", invoiceId: invoice.id };
  } catch (error: any) {
    console.error("CREATE_INVOICE_ERROR", error);
    return { success: false, message: error.message || "Failed to create invoice." };
  }
}

export async function getAllInvoices() {
  try {
    await checkBillingAuth();

    return await prisma.invoice.findMany({
      include: {
        client: { select: { name: true, isArchived: true } },
        project: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("GET_INVOICES_ERROR", error);
    return [];
  }
}

export async function getInvoiceById(id: string) {
  try {
    await checkBillingAuth();

    return await prisma.invoice.findUnique({
      where: { id },
      include: {
        client: true,
        project: true,
        tasks: true,
        lineItems: true,
        payments: { orderBy: { paymentDate: "desc" } },
      },
    });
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
        ...(status === InvoiceStatus.PAID ? { paidAt: new Date() } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId,
        userRole: role,
        action: "INVOICE_STATUS_UPDATE",
        targetId: id,
        details: `Updated invoice ${invoice.invoiceNumber} status to ${status}.`,
      },
    });

    invalidateDashboardCache();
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
    return await prisma.task.findMany({
      where: {
        projectId,
        isArchived: false,
        invoiceId: null,
        price: { not: null, gt: 0 },
      },
      select: {
        id: true,
        name: true,
        price: true,
        status: true,
      },
      orderBy: { createdAt: "asc" },
    });
  } catch (error) {
    console.error("GET_UNBILLED_TASKS_ERROR", error);
    return [];
  }
}

export async function getAvailableTasksForInvoice(projectId: string, invoiceId?: string) {
  try {
    await checkBillingAuth();
    return await prisma.task.findMany({
      where: {
        projectId,
        isArchived: false,
        price: { not: null, gt: 0 },
        OR: [{ invoiceId: null }, ...(invoiceId ? [{ invoiceId }] : [])],
      },
      select: {
        id: true,
        name: true,
        price: true,
        status: true,
        invoiceId: true,
      },
      orderBy: { createdAt: "asc" },
    });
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
  currency?: string;
  exchangeRateToBase?: number;
  taxType?: "CGST_SGST" | "IGST" | "NONE";
  gstEnabled: boolean;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  dueDate?: string;
  notes?: string;
  status?: InvoiceStatus;
};

export async function updateInvoice(input: UpdateInvoiceInput) {
  try {
    const { userId, role } = await checkBillingAuth();

    const existingInvoice = await prisma.invoice.findUnique({
      where: { id: input.invoiceId },
      include: { tasks: true, lineItems: true },
    });

    if (!existingInvoice) {
      return { success: false, message: "Invoice not found." };
    }

    const tasks = await prisma.task.findMany({
      where: { id: { in: input.taskIds } },
      select: { id: true, price: true },
    });

    let subtotal = tasks.reduce((sum, t) => sum + (t.price || 0), 0);

    if (input.customLineItems?.length) {
      subtotal += input.customLineItems.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0
      );
    }

    const discountAmount = input.discountAmount || 0;
    const taxableAmount = Math.max(0, subtotal - discountAmount);

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;
    const cgstRate = input.cgstRate ?? 9;
    const sgstRate = input.sgstRate ?? 9;
    const igstRate = input.igstRate ?? 18;
    const effectiveTaxType = input.gstEnabled ? input.taxType || "CGST_SGST" : "NONE";

    if (effectiveTaxType === "CGST_SGST") {
      cgstAmount = Number(((taxableAmount * cgstRate) / 100).toFixed(2));
      sgstAmount = Number(((taxableAmount * sgstRate) / 100).toFixed(2));
    } else if (effectiveTaxType === "IGST") {
      igstAmount = Number(((taxableAmount * igstRate) / 100).toFixed(2));
    }

    const totalAmount = Number((taxableAmount + cgstAmount + sgstAmount + igstAmount).toFixed(2));
    const currency = input.currency || existingInvoice.currency || "INR";

    const settings = await prisma.agencySettings.findFirst();
    const fxRates = parseFxRates(settings?.fxRates);
    const { exchangeRateToBase, baseAmount } = convertCurrencyToBase(
      totalAmount,
      currency,
      fxRates,
      input.exchangeRateToBase
    );

    let newStatus = input.status || existingInvoice.status;
    const balanceDue = totalAmount - existingInvoice.amountPaid;
    if (existingInvoice.amountPaid > 0 && newStatus !== InvoiceStatus.CANCELLED) {
      newStatus = balanceDue <= 0 ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID;
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.updateMany({
        where: { invoiceId: input.invoiceId, id: { notIn: input.taskIds } },
        data: { invoiceId: null },
      });

      if (input.taskIds.length > 0) {
        await tx.task.updateMany({
          where: { id: { in: input.taskIds } },
          data: { invoiceId: input.invoiceId },
        });
      }

      await tx.invoiceLineItem.deleteMany({ where: { invoiceId: input.invoiceId } });

      if (input.customLineItems?.length) {
        await tx.invoiceLineItem.createMany({
          data: input.customLineItems.map((item) => ({
            invoiceId: input.invoiceId,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            amount: Number((item.quantity * item.unitPrice).toFixed(2)),
          })),
        });
      }

      await tx.invoice.update({
        where: { id: input.invoiceId },
        data: {
          clientId: input.clientId,
          currency,
          exchangeRateToBase,
          baseTotalAmount: baseAmount,
          subtotal,
          discountAmount,
          taxType: effectiveTaxType,
          gstEnabled: effectiveTaxType !== "NONE",
          cgstRate,
          sgstRate,
          igstRate,
          cgstAmount,
          sgstAmount,
          igstAmount,
          totalAmount,
          status: newStatus,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          notes: input.notes || null,
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_UPDATE",
          targetId: input.invoiceId,
          details: `Updated invoice ${existingInvoice.invoiceNumber}. New total: ${formatCurrency(totalAmount, currency)}`,
        },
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

/**
 * NON-DESTRUCTIVE VOID / CANCEL INVOICE (Zero Hard Deletion)
 * Preserves sequential invoice number & ledger history while unlinking tasks if DRAFT.
 */
export async function deleteInvoice(id: string, reason: string = "Voided by Management") {
  try {
    const { userId, role } = await checkBillingAuth();

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) return { success: false, message: "Invoice not found." };
    if (invoice.status === InvoiceStatus.CANCELLED) {
      return { success: false, message: "Invoice is already cancelled." };
    }

    await prisma.$transaction(async (tx) => {
      // Release tasks back to unbilled queue so they can be re-invoiced cleanly
      await tx.task.updateMany({
        where: { invoiceId: id },
        data: { invoiceId: null },
      });

      await tx.invoice.update({
        where: { id },
        data: {
          status: InvoiceStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelledBy: userId,
          cancelReason: reason,
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_VOID",
          targetId: id,
          details: `VOIDED (Zero Hard Delete): Invoice ${invoice.invoiceNumber}. Reason: ${reason}`,
        },
      });
    });

    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/billing/${id}`);
    revalidatePath(`/dashboard/projects/${invoice.projectId}`);

    return { success: true, message: `Invoice ${invoice.invoiceNumber} voided (preserved in ledger).` };
  } catch (error: any) {
    console.error("VOID_INVOICE_ERROR", error);
    return { success: false, message: error.message || "Failed to void invoice." };
  }
}

export async function recordPayment(
  invoiceId: string,
  amount: number,
  method: string = "BANK_TRANSFER",
  reference?: string,
  notes?: string
) {
  try {
    const { userId, role } = await checkBillingAuth();

    const parsed = recordPaymentSchema.safeParse({
      invoiceId,
      amount,
      method,
      reference,
      notes,
    });
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message || "Invalid payment data." };
    }

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) return { success: false, message: "Invoice not found." };

    const newAmountPaid = Number((invoice.amountPaid + amount).toFixed(2));
    const balanceDue = Number((invoice.totalAmount - newAmountPaid).toFixed(2));

    let newStatus = invoice.status;
    if (balanceDue <= 0) {
      newStatus = InvoiceStatus.PAID;
    } else if (newAmountPaid > 0) {
      newStatus = InvoiceStatus.PARTIALLY_PAID;
    }

    await prisma.$transaction([
      prisma.invoicePayment.create({
        data: {
          invoiceId,
          amount,
          method,
          reference: reference || null,
          notes: notes || null,
          recordedBy: userId,
        },
      }),
      prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          amountPaid: newAmountPaid,
          status: newStatus,
          ...(newStatus === InvoiceStatus.PAID && !invoice.paidAt ? { paidAt: new Date() } : {}),
        },
      }),
      prisma.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_PAYMENT",
          targetId: invoiceId,
          details: `Recorded payment of ${formatCurrency(amount, invoice.currency)} (${method}${reference ? ` • Ref: ${reference}` : ""}) for ${invoice.invoiceNumber}. Balance: ${formatCurrency(Math.max(0, balanceDue), invoice.currency)}.`,
        },
      }),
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
