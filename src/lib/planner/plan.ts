import { z } from "zod";

const label = z.string().trim().min(1).max(200);
const date = z.union([z.iso.date(), z.literal("")]);
const money = z.number().nonnegative().max(1e12).nullable();
export const work = z.object({
  name: label,
  description: z.string().max(3000),
  owner: label,
  start: date,
  end: date,
});
export const task = work.extend({
  milestone: label,
  hours: z.number().positive().max(10000).nullable(),
  allocation: money,
  acceptance: label,
  after: z.array(z.number().int().positive()).max(40),
  subtasks: z.array(work).max(15),
});
export const proposal = z.object({
  name: label,
  description: z.string().max(5000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  start: date,
  end: date,
  budget: money,
  tasks: z.array(task).min(1).max(40),
});
// Client prices are entered by people and excluded from the AI proposal schema.
export const billablePrice = money.refine(v => v === null || Number(v.toFixed(2)) === v, "Use at most two decimal places.");
export const schema = proposal.extend({
  agreedPrice: billablePrice.optional(),
  quoteDiscount: billablePrice.optional(),
  tasks: z.array(task.extend({ price: billablePrice.optional() })).min(1).max(40),
  clientId: label,
  managerId: label,
  team: z.array(label).min(1).max(50),
  currency: z.string().regex(/^[A-Z]{3}$/),
});
export type Plan = z.infer<typeof schema>;
export type Work = z.infer<typeof work>;
export type Draft = { id: string; revision: number; plan: Plan };
export function validate(plan: Plan, existing: string[] = []) {
  const discount = plan.quoteDiscount ?? 0;
  const names = new Set(existing.map((n) => n.trim().toLowerCase()));
  const errors = new Set<string>();
  if (discount && plan.agreedPrice == null) errors.add("Enter the agreed price after discount.");
  if (plan.agreedPrice != null && (plan.budget ?? 0) > plan.agreedPrice)
    errors.add("Execution budget exceeds the agreed price.");
  function dates(
    item: Pick<Work, "start" | "end" | "name">,
    parent?: { start: string; end: string },
  ) {
    if (item.start && item.end && item.start > item.end)
      errors.add(item.name + ": start follows deadline.");
    for (const d of [item.start, item.end]) {
      if (
        d &&
        parent &&
        ((parent.start && d < parent.start) || (parent.end && d > parent.end))
      )
        errors.add(item.name + ": date outside parent schedule.");
    }
  }
  dates(plan);
  if (!existing.length && plan.name.trim().toLowerCase() === "untitled project")
    errors.add("Give the project a descriptive name before approving.");
  let allocated = 0;
  plan.tasks.forEach((t, i) => {
    const key = t.name.trim().toLowerCase();
    if (names.has(key)) errors.add("Duplicate task: " + t.name);
    names.add(key);
    dates(t, plan);
    for (const n of t.after) {
      if (!Number.isInteger(n) || n < 1 || n > i)
        errors.add(t.name + ": choose earlier prerequisites.");
      else if (t.start && plan.tasks[n - 1].end > t.start)
        errors.add(t.name + ": starts before prerequisite finishes.");
    }
    for (const s of t.subtasks)
      dates(s, { start: t.start || plan.start, end: t.end || plan.end });
    for (const w of [t, ...t.subtasks])
      if (!plan.team.includes(w.owner))
        errors.add(w.name + ": select an eligible owner.");
    allocated += Math.round((t.allocation ?? 0) * 100);
  });
  if (plan.budget !== null && allocated > Math.round(plan.budget * 100))
    errors.add("Allocations exceed budget.");
  if (plan.budget === null && allocated > 0)
    errors.add("Enter an execution budget before allocating funds.");
  return [...errors];
}
