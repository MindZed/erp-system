"use server";
import {checkGST,type GST} from "@/lib/billing/gst";
import {Prisma} from "@prisma/client";

import { draftNumber, generateAtomicInvoiceNumber } from "@/lib/billing/sequence";
import { after } from "next/server";
import { capture } from "@/lib/billing/documents";
import { archivePending } from "@/lib/billing/archive";
import { settle } from "@/lib/billing/payment";
import { indiaDay } from "@/lib/billing/status";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, InvoiceStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  convertCurrencyToBase,
  parseFxRates,
  formatCurrency,
} from "@/lib/currency";
import {
  createInvoiceSchema,
  recordPaymentSchema,
} from "@/lib/validations/schemas";
import { invalidateDashboardCache } from "@/lib/perf-cache";

async function checkBillingAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const role = (session.user as any).role as UserRole;
  if (role !== UserRole.ADMIN && role !== UserRole.MANAGER) {
    throw new Error(
      "Access Denied: Only Admins and Managers can manage billing.",
    );
  }

  return { userId: session.user.id!, role };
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
  gstDetails?: GST;
  billingAddress?: string;
  discountAmount?: number;
  customLineItems?: {
    description: string;
    quantity: number;
    unitPrice: number;
  }[];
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
      return {
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid invoice input.",
      };
    }

    const data = parsed.data;

    if (
      !(await prisma.project.count({
        where: { id: data.projectId, clientId: data.clientId },
      }))
    )
      throw Error("Invalid client or project.");
    const tasks = await prisma.task.findMany({
      where: {
        id: { in: data.taskIds },
        projectId: data.projectId,
        invoiceId: null,
        isArchived: false,
      },
      select: { id: true, price: true },
    });

    if (tasks.length !== data.taskIds.length)
      throw Error("Task list changed. Refresh and try again.");
    let subtotal = tasks.reduce((sum, t) => sum + (t.price || 0), 0);

    if (data.customLineItems?.length) {
      subtotal += data.customLineItems.reduce(
        (sum, item) =>
          sum + Number((item.quantity * item.unitPrice).toFixed(2)),
        0,
      );
    }

    const discountAmount = data.discountAmount || 0;
    if (discountAmount > subtotal) throw Error("Discount exceeds subtotal.");
    const taxableAmount = Math.max(0, subtotal - discountAmount);

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;
    const cgstRate = data.cgstRate ?? 9;
    const sgstRate = data.sgstRate ?? 9;
    const igstRate = data.igstRate ?? 18;

    const effectiveTaxType = data.gstEnabled ? data.taxType : "NONE";

    if (effectiveTaxType === "CGST_SGST" && !input.gstDetails?.reverse) {
      cgstAmount = Number(((taxableAmount * cgstRate) / 100).toFixed(2));
      sgstAmount = Number(((taxableAmount * sgstRate) / 100).toFixed(2));
    } else if (effectiveTaxType === "IGST" && !input.gstDetails?.reverse) {
      igstAmount = Number(((taxableAmount * igstRate) / 100).toFixed(2));
    }

    const totalAmount = Number(
      (taxableAmount + cgstAmount + sgstAmount + igstAmount).toFixed(2),
    );

    const settings = await prisma.agencySettings.findFirst();
    const fxRates = parseFxRates(settings?.fxRates);
    const { exchangeRateToBase, baseAmount } = convertCurrencyToBase(
      totalAmount,
      data.currency,
      fxRates,
      data.exchangeRateToBase,
    );

    const invoice = await prisma.$transaction(async (tx) => {
      const invoiceNumber = draftNumber();

      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          gstDetails: data.gstEnabled ? data.gstDetails : undefined,
          billingAddress: data.billingAddress || null,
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
          issueDate: new Date(indiaDay()),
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
        const claimed = await tx.task.updateMany({
          where: { id: { in: tasks.map((t) => t.id) }, invoiceId: null },
          data: { invoiceId: newInvoice.id },
        });
        if (claimed.count !== tasks.length)
          throw Error("Task already invoiced.");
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

    return {
      success: true,
      message: "Invoice created successfully.",
      invoiceId: invoice.id,
    };
  } catch (error: any) {
    console.error("CREATE_INVOICE_ERROR", error);
    return {
      success: false,
      message: error.message || "Failed to create invoice.",
    };
  }
}

export async function getAllInvoices() {
  try {
    await checkBillingAuth();

    return await prisma.invoice.findMany({
      include: {
        payments: { select: { amount: true, paymentDate: true } },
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
        documents: {
          select: { id: true, state: true, createdAt: true, objectKey: true },
          orderBy: { createdAt: "desc" },
        },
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

    if (status !== InvoiceStatus.SENT)
      throw Error("Use receipts to settle an invoice.");
    const invoice = await prisma.$transaction(
      async (tx) => {
        const day = indiaDay();
        const invoiceNumber = await generateAtomicInvoiceNumber(tx, day);
        const row = await tx.invoice.update({
          where: { id, status: "DRAFT", amountPaid: 0, totalAmount: { gt: 0 } },
          data: { status, invoiceNumber, issueDate: new Date(day) },
        });
        const issued = await capture(tx, id);
        if (row.gstEnabled) {
          const {company,invoice} = issued.snapshot as unknown as import("@/lib/billing/documents").Snapshot;
          if (!company.address || !invoice.client.address) throw Error("Supplier and client billing addresses required. Edit the draft.");
          const g=checkGST(row.gstDetails,row.taxType,company.taxId,[...invoice.tasks.map(t=>t.name),...invoice.lineItems.map(l=>l.description)]);
          if(g.reverse && (row.cgstAmount || row.sgstAmount || row.igstAmount)) throw Error("Review reverse charge amounts.");
        }
        await tx.auditLog.create({
          data: {
            userId,
            userRole: role,
            action: "INVOICE_ISSUED",
            targetId: id,
            details: row.invoiceNumber,
          },
        });
        return row;
      },
      { timeout: 15000 },
    );
    after(() => archivePending(id));
    invalidateDashboardCache();
    revalidatePath(`/dashboard/billing/${id}`);
    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/projects/${invoice.projectId}`);

    return { success: true, message: `Invoice marked as ${status}.` };
  } catch (error: any) {
    console.error("UPDATE_INVOICE_STATUS_ERROR", error);
    return {
      success: false,
      message: error.message || "Failed to update invoice status.",
    };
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

export async function getAvailableTasksForInvoice(
  projectId: string,
  invoiceId?: string,
) {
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
  customLineItems?: {
    description: string;
    quantity: number;
    unitPrice: number;
  }[];
  gstDetails?: GST;
  billingAddress?: string;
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

    if (existingInvoice.status !== "DRAFT" || existingInvoice.amountPaid > 0)
      throw Error("Only unpaid drafts can be edited.");
    const valid = createInvoiceSchema.safeParse({
      ...input,
      projectId: existingInvoice.projectId,
      currency: input.currency || existingInvoice.currency,
    });
    if (!valid.success) throw Error(valid.error.issues[0].message);
    const tasks = await prisma.task.findMany({
      where: {
        id: { in: input.taskIds },
        projectId: existingInvoice.projectId,
        isArchived: false,
        OR: [{ invoiceId: null }, { invoiceId: input.invoiceId }],
      },
      select: { id: true, price: true },
    });

    if (tasks.length !== input.taskIds.length) throw Error("Invalid tasks.");
    let subtotal = tasks.reduce((sum, t) => sum + (t.price || 0), 0);

    if (input.customLineItems?.length) {
      subtotal += input.customLineItems.reduce(
        (sum, item) =>
          sum + Number((item.quantity * item.unitPrice).toFixed(2)),
        0,
      );
    }

    const discountAmount = input.discountAmount || 0;
    if (discountAmount > subtotal) throw Error("Discount exceeds subtotal.");
    const taxableAmount = Math.max(0, subtotal - discountAmount);

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;
    const cgstRate = input.cgstRate ?? 9;
    const sgstRate = input.sgstRate ?? 9;
    const igstRate = input.igstRate ?? 18;
    const effectiveTaxType = input.gstEnabled
      ? input.taxType || "CGST_SGST"
      : "NONE";

    if (effectiveTaxType === "CGST_SGST" && !input.gstDetails?.reverse) {
      cgstAmount = Number(((taxableAmount * cgstRate) / 100).toFixed(2));
      sgstAmount = Number(((taxableAmount * sgstRate) / 100).toFixed(2));
    } else if (effectiveTaxType === "IGST" && !input.gstDetails?.reverse) {
      igstAmount = Number(((taxableAmount * igstRate) / 100).toFixed(2));
    }

    const totalAmount = Number(
      (taxableAmount + cgstAmount + sgstAmount + igstAmount).toFixed(2),
    );
    const currency = input.currency || existingInvoice.currency || "INR";

    const settings = await prisma.agencySettings.findFirst();
    const fxRates = parseFxRates(settings?.fxRates);
    const { exchangeRateToBase, baseAmount } = convertCurrencyToBase(
      totalAmount,
      currency,
      fxRates,
      input.exchangeRateToBase,
    );

    await prisma.$transaction(async (tx) => {
      await tx.invoice.update({
        where: {
          id: input.invoiceId,
          status: "DRAFT",
          updatedAt: existingInvoice.updatedAt,
        },
        data: { status: "DRAFT" },
      });
      await tx.task.updateMany({
        where: { invoiceId: input.invoiceId, id: { notIn: input.taskIds } },
        data: { invoiceId: null },
      });

      if (input.taskIds.length > 0) {
        const claimed = await tx.task.updateMany({
          where: {
            id: { in: input.taskIds },
            OR: [{ invoiceId: null }, { invoiceId: input.invoiceId }],
          },
          data: { invoiceId: input.invoiceId },
        });
        if (claimed.count !== input.taskIds.length)
          throw Error("Task already invoiced.");
      }

      await tx.invoiceLineItem.deleteMany({
        where: { invoiceId: input.invoiceId },
      });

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
          gstDetails: input.gstEnabled && valid.data.gstDetails ? valid.data.gstDetails : Prisma.DbNull,
          billingAddress: valid.data.billingAddress || null,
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
          status: "DRAFT",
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
    return {
      success: false,
      message: error.message || "Failed to update invoice.",
    };
  }
}

/**
 * NON-DESTRUCTIVE VOID / CANCEL INVOICE (Zero Hard Deletion)
 * Preserves sequential invoice number & ledger history while unlinking tasks if DRAFT.
 */
export async function deleteInvoice(
  id: string,
  reason: string = "Voided by Management",
) {
  try {
    const { userId, role } = await checkBillingAuth();

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) return { success: false, message: "Invoice not found." };
    if (invoice.amountPaid > 0 || invoice.status === "PAID")
      return {
        success: false,
        message: "Invoices with receipts cannot be voided.",
      };
    if (invoice.status === InvoiceStatus.CANCELLED) {
      return { success: false, message: "Invoice is already cancelled." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.invoice.update({
        where: { id, amountPaid: 0, updatedAt: invoice.updatedAt },
        data: {
          status: "CANCELLED",
          cancelReason: reason,
          cancelledAt: new Date(),
          cancelledBy: userId,
        },
      });
      await capture(tx, id);
      // Release tasks back to unbilled queue so they can be re-invoiced cleanly
      await tx.task.updateMany({
        where: { invoiceId: id },
        data: { invoiceId: null },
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

    after(() => archivePending(id));
    return {
      success: true,
      message: `Invoice ${invoice.invoiceNumber} voided (preserved in ledger).`,
    };
  } catch (error: any) {
    console.error("VOID_INVOICE_ERROR", error);
    return {
      success: false,
      message: error.message || "Failed to void invoice.",
    };
  }
}

export async function recordPayment(
  invoiceId: string,
  amount: number,
  method: string = "BANK_TRANSFER",
  reference?: string,
  notes?: string,
  key?: string,
  upload?: FormData,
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
      return {
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid payment data.",
      };
    }

    if (!key || !/^[a-f0-9-]{36}$/.test(key))
      throw Error("Missing receipt identifier. Reload the invoice.");
    const file = upload?.get("proof");
    const invoice = await settle(prisma, parsed.data, key, userId, role, file instanceof File && file.size ? file : undefined);
    after(() => archivePending(invoiceId));
    invalidateDashboardCache();
    revalidatePath(`/dashboard/billing/${invoiceId}`);
    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/projects/${invoice.projectId}`);

    return { success: true, message: "Payment recorded successfully." };
  } catch (error: any) {
    console.error("RECORD_PAYMENT_ERROR", error);
    return {
      success: false,
      message: error.message || "Failed to record payment.",
    };
  }
}

export async function attachPaymentProof(data: FormData) {
  const { userId,role } = await checkBillingAuth();
  const id=String(data.get("payment"));
  const file=data.get("proof");
  if (!(file instanceof File)) throw Error("Select a payment proof.");
  const p=await prisma.invoicePayment.findUniqueOrThrow({where:{id,proofKey:null}});
  const {storeProof}=await import("@/lib/billing/proof");
  const proofKey=await storeProof(p.invoiceId,id,file);
  await prisma.$transaction([
    prisma.invoicePayment.update({where:{id,proofKey:null},data:{proofKey}}),
    prisma.auditLog.create({data:{userId,userRole:role,targetId:p.invoiceId,action:"PAYMENT_PROOF_ADDED",details:id}})
  ]);
  revalidatePath("/dashboard/billing/"+p.invoiceId);
}
