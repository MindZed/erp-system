import type { PrismaClient } from "@prisma/client";
import { capture } from "./documents";
import { minor } from "./status";
export async function settle(
  db: PrismaClient,
  receipt: {
    invoiceId: string;
    amount: number;
    method: string;
    reference?: string;
    notes?: string;
  },
  key: string,
  userId: string,
  role: string,
  proof?: File,
) {
  const { invoiceId, amount, method, reference, notes } = receipt;
  const cents = minor(amount);
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents / 100 !== amount)
    throw Error("Enter a positive payment with at most two decimal places.");
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Invoice" WHERE id=${invoiceId} FOR UPDATE`;
      const invoice = await tx.invoice.findUniqueOrThrow({
        where: { id: invoiceId },
      });
      const prior = await tx.invoicePayment.findUnique({ where: { id: key } });
      if (prior) {
        if (
          prior.invoiceId !== invoiceId ||
          prior.amount !== amount ||
          prior.method !== method ||
          prior.recordedBy !== userId ||
          prior.reference !== (reference || null)
        )
          throw Error("Payment request already used.");
        return invoice;
      }
      if (!["SENT", "PARTIALLY_PAID", "OVERDUE"].includes(invoice.status))
        throw Error("Only open invoices can receive payments.");
      const received = minor(invoice.amountPaid) + cents;
      if (received > minor(invoice.totalAmount))
        throw Error("Payment exceeds the outstanding balance.");
      if (
        reference &&
        (await tx.invoicePayment.count({ where: { invoiceId, reference } }))
      )
        throw Error("Payment reference already recorded.");
      const paid = received === minor(invoice.totalAmount);
      const now = new Date();
      const proofKey = proof ? await (await import("./proof")).storeProof(invoiceId, key, proof) : null;
      await tx.invoicePayment.create({
        data: {
          id: key, proofKey,
          invoiceId,
          amount,
          method,
          reference: reference || null,
          notes,
          recordedBy: userId,
          paymentDate: now,
        },
      });
      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          amountPaid: received / 100,
          status: paid ? "PAID" : "PARTIALLY_PAID",
          paidAt: paid ? now : null,
        },
      });
      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "INVOICE_PAYMENT",
          targetId: invoiceId,
          details: JSON.stringify({
            receipt: key,
            amount,
            method,
            currency: invoice.currency,
          }),
        },
      });
      await capture(tx, invoiceId);
      return invoice;
    },
    { timeout: 15000 },
  );
}
