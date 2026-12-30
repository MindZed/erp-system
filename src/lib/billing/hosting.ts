import { z } from "zod";
import { lastDay } from "./sla";
export const types = [
  "Hosting",
  "Server",
  "Domain",
  "SSL",
  "Database",
  "Storage",
  "Other",
] as const;
export const states = ["Managed", "Suspended", "Cancelled"] as const;
export const taxes = ["Review", "NONE", "CGST_SGST", "IGST"] as const;
export const offsets = [30, 15, 7, 1, 0, -1];
export const addresses = (s: string) =>
  s
    .split(/[,;]/)
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
export const recipients = z.object({
  to: z.string().max(1000),
  cc: z.string().max(1000),
  bcc: z.string().max(1000),
});
export function validRecipients(r: z.infer<typeof recipients>) {
  const all = [...addresses(r.to), ...addresses(r.cc), ...addresses(r.bcc)];
  return (
    addresses(r.to).length > 0 &&
    all.length <= 25 &&
    new Set(all).size === all.length &&
    all.every((a) => z.email().safeParse(a).success)
  );
}
const line = z
  .string()
  .trim()
  .min(1)
  .max(150)
  .regex(/^[^\r\n]+$/);
const amount = z
  .number()
  .nonnegative()
  .max(1e9)
  .refine((n) => Math.round(n * 100) / 100 === n);
export const serviceSchema = recipients
  .extend({
    type: z.enum(types),
    name: line,
    provider: line,
    plan: line,
    resources: z.string().max(400),
    start: z.iso.date().refine((x) => x >= "1900-01-01" && x < "9900-01-01"),
    coverageFrom: z.iso.date().optional(),
    length: z.number().int().positive(),
    unit: z.enum(["years", "months", "days"]),
    cost: amount,
    price: amount,
    state: z.enum(states),
    autoDraft: z.boolean(),
    notify: z.boolean(),
    tax: z.enum(taxes),
    rate: z.number().min(0).max(100),
  })
  .refine(
    (t) =>
      t.length <= { days: 36525, months: 1200, years: 100 }[t.unit] &&
      (!t.notify || validRecipients(t)) &&
      (!t.autoDraft ||
        (t.price > 0 &&
          t.tax !== "Review" &&
          (t.tax === "NONE" || t.rate > 0))),
  );
export type Service = z.infer<typeof serviceSchema>;
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10);
}
export function daysLeft(end: string, today: string) {
  return Math.round((Date.parse(end) - Date.parse(today)) / 86400000);
}
export function status(t: Service, today: string) {
  if (t.state !== "Managed") return t.state;
  if ((t.coverageFrom || t.start) > today) return "Scheduled";
  const n = daysLeft(lastDay(t), today);
  return n < 0 ? "Expired" : n <= 30 ? "Expiring" : "Active";
}
export function nextTerm(t: Service) {
  return {
    ...t,
    coverageFrom: t.coverageFrom || t.start,
    start: shift(lastDay(t), 1),
  };
}
export function notice(t: Service) {
  const end = lastDay(t);
  return {
    subject: "Service renewal reminder — " + t.name + " · " + end,
    text:
      "Hello,\n\nYour " +
      t.type.toLowerCase() +
      " service (" +
      t.name +
      ") is covered through " +
      end +
      " inclusive. Please reply to confirm whether you would like to renew. If you already arranged renewal, please disregard this reminder.\n\nMindZed Technologies\nhello@mindzed.tech",
  };
}
export function renewalData(t: Service) {
  const next = nextTerm(t);
  const split = t.tax === "CGST_SGST" ? t.rate / 2 : 0,
    full = t.tax === "IGST" ? t.rate : 0;
  const cgstAmount = Math.round(t.price * split) / 100,
    igstAmount = Math.round(t.price * full) / 100;
  return {
    subtotal: t.price,
    taxType: t.tax,
    gstEnabled: t.tax !== "NONE",
    cgstRate: split,
    sgstRate: split,
    igstRate: full,
    cgstAmount,
    sgstAmount: cgstAmount,
    igstAmount,
    totalAmount:
      Math.round((t.price + cgstAmount * 2 + igstAmount) * 100) / 100,
    lineItems: {
      create: {
        description: t.name + " · " + next.start + " to " + lastDay(next),
        quantity: 1,
        unitPrice: t.price,
        amount: t.price,
      },
    },
  };
}
