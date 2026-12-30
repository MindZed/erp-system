import type { GST } from "./gst";
import type { Prisma } from "@prisma/client";
import { createHash } from "node:crypto";
import { indiaDay, paymentState } from "./status";

export const invoiceInclude = {
  client: {
    select: { name: true, companyName: true, address: true, gstId: true },
  },
  project: { select: { name: true } },
  tasks: {
    select: { id: true, name: true, price: true },
    orderBy: { id: "asc" },
  },
  lineItems: { orderBy: { id: "asc" } },
  payments: {
    select: {
      id: true,
      amount: true,
      method: true,
      reference: true,
      paymentDate: true,
    },
    orderBy: { paymentDate: "desc" },
  },
} as const;
export type InvoiceData = Prisma.InvoiceGetPayload<{
  include: typeof invoiceInclude;
}>;
export type Snapshot = {
  invoice: InvoiceData;
  today: string;
  company: {
    companyName: string;
    address: string | null;
    taxId: string | null;
    bankDetails: string | null;
    intlBankDetails: string | null;
  };
};
export const hash = (s: string | Buffer) =>
  createHash("sha256").update(s).digest("hex");
export async function capture(tx: Prisma.TransactionClient, id: string) {
  const current = await tx.invoice.findUniqueOrThrow({
    where: { id },
    include: invoiceInclude,
  });
  if (current.billingAddress) current.client.address = current.billingAddress;
  if (current.gstEnabled && current.gstDetails) current.client.gstId = (current.gstDetails as GST).gstin || null;
  const latest = await tx.invoiceDocument.findFirst({
    where: { invoiceId: id },
    orderBy: { createdAt: "desc" },
  });
  const original = latest?.snapshot as unknown as Snapshot | undefined;
  const company =
    original?.company ??
    (await tx.agencySettings.findFirst({
      select: {
        companyName: true,
        address: true,
        taxId: true,
        bankDetails: true,
        intlBankDetails: true,
      },
    }));
  if (!company)
    throw new Error("Set up billing details before issuing an invoice.");
  // Issued line items and parties stay fixed even if project records change later.
  const invoice = original
    ? {
        ...original.invoice,
        cancelReason: current.cancelReason,
        payments: current.payments,
        status: current.status,
        amountPaid: current.amountPaid,
        paidAt: current.paidAt,
        updatedAt: current.updatedAt,
      }
    : current;
  const today = indiaDay();
  const state = paymentState(invoice, today);
  const snapshot = { company, invoice, today };
  const key = hash(
    [
      id,
      current.updatedAt.toISOString(),
      state.code,
      state.code === "OVERDUE" ? today : "",
    ].join("/"),
  );
  if (current.status === "DRAFT")
    return {
      id: key,
      snapshot,
      objectKey: null,
      checksum: null,
      state: state.caption,
    };
  const row = await tx.invoiceDocument.upsert({
    where: { id: key },
    update: {},
    create: {
      id: key,
      invoiceId: id,
      state: state.caption,
      snapshot: JSON.parse(JSON.stringify(snapshot)),
    },
  });
  return { ...row, snapshot: row.snapshot as unknown as Snapshot };
}
