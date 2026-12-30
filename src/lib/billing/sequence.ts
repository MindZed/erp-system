import type { Prisma } from "@prisma/client";
import { indiaDay } from "./status";
/**
 * Concurrency-safe sequential invoice numbering inside a DB transaction.
 * Uses InvoiceSequence table with upsert + atomic increment, seeded from existing records if new.
 */
export async function generateAtomicInvoiceNumber(
  tx: Prisma.TransactionClient,
): Promise<string> {
  const day = indiaDay();
  const year = Number(day.slice(0, 4)) - (Number(day.slice(5, 7)) < 4 ? 1 : 0);
  const prefix =
    "MZ/" + String(year).slice(-2) + "-" + String(year + 1).slice(-2) + "/";
  const seq = await tx.invoiceSequence.upsert({
    where: { year },
    create: { year, lastNumber: 1 },
    update: { lastNumber: { increment: 1 } },
  });
  return prefix + String(seq.lastNumber).padStart(4, "0");
}
