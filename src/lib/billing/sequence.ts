import type { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { indiaDay } from "./status";

export const draftNumber = () => "DRAFT-" + randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();

export function financialYear(day: string) {
  return Number(day.slice(0, 4)) - (Number(day.slice(5, 7)) < 4 ? 1 : 0);
}

export function seriesPrefix(year: number) {
  return "MZ/" + String(year).slice(-2) + String(year+1).slice(-2) + "/A";
}

// The counter increment rolls back together with issuance if any validation fails.
export async function generateAtomicInvoiceNumber(
  tx: Prisma.TransactionClient,
  day = indiaDay(),
): Promise<string> {
  const year = financialYear(day);
  const [row] = await tx.$queryRaw<{lastNumber:number}[]>`
    INSERT INTO "InvoiceSequence" ("year","lastNumber") VALUES (${year},4821)
    ON CONFLICT ("year") DO UPDATE SET "lastNumber" =
      GREATEST("InvoiceSequence"."lastNumber" + 1, 4821)
    RETURNING "lastNumber"
  `;
  const number = seriesPrefix(year) + row.lastNumber;
  if (number.length > 16) throw Error("Invoice series exhausted.");
  return number;
}
