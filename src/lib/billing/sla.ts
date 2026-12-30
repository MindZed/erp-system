import { z } from "zod";

const field = (max = 400) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => value.split(/\r\n?|\n/).length <= 16);
export const slaInput = z
  .object({
    projectId: field(100).regex(/^[a-zA-Z0-9_-]+$/),
    invoiceId: z.string().max(100),
    service: field(160),
    start: z.iso
      .date()
      .refine(
        (x) => Number(x.slice(0, 4)) >= 1900 && Number(x.slice(0, 4)) < 9900,
      ),
    length: z.number().int().positive(),
    unit: z.enum(["days", "months", "years"]),
    scope: field(),
    uptime: z.number().positive().max(100),
    measurement: field(),
    support: field(),
    response: field(),
    backups: field(),
    exclusions: field(),
    remedy: field(),
    renewal: field(),
  })
  .refine((t) => t.length <= { days: 36525, months: 1200, years: 100 }[t.unit]);
export type Terms = z.infer<typeof slaInput>;
export function lastDay({
  start,
  length,
  unit,
}: Pick<Terms, "start" | "length" | "unit">) {
  const day = new Date(start);
  if (unit === "days") day.setUTCDate(day.getUTCDate() + length - 1);
  else {
    const target = day.getUTCMonth() + length * (unit === "years" ? 12 : 1);
    const max = new Date(
      Date.UTC(day.getUTCFullYear(), target + 1, 0),
    ).getUTCDate();
    // Through the day before the anniversary, or the last day of a shorter month.
    day.setUTCMonth(target, Math.min(max, day.getUTCDate() - 1));
  }
  return day.toISOString().slice(0, 10);
}
export const clauses = {
  scope: "Hosting scope and capacity",
  measurement: "Availability measurement and outage reporting",
  support: "Support hours, time zone and contact",
  response: "Incident priorities, response and escalation",
  backups: "Backup frequency, retention and recovery",
  exclusions: "Maintenance notice, exclusions and client duties",
  remedy: "Service credits and claims process",
  renewal: "Fees, renewal, termination and data return",
};
export type Agreement = {
  terms: Terms;
  client: string;
  provider: string;
  project: string;
  invoice: string;
  end: string;
};
