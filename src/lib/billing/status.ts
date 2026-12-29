export type InvoiceAmounts = {
  status: string;
  totalAmount: number;
  amountPaid: number;
  dueDate: Date | string | null;
};
export const minor = (n: number) => Math.round(n * 100);
export const indiaDay = (now = new Date()) =>
  new Date(now.getTime() + 19800000).toISOString().slice(0, 10);
export const dayAfter = (days: number) =>
  new Date(Date.parse(indiaDay()) + days * 86400000).toISOString().slice(0, 10);
export function paymentState(i: InvoiceAmounts, today = indiaDay()) {
  const balance = Math.max(0, minor(i.totalAmount) - minor(i.amountPaid)) / 100;
  const days = i.dueDate
    ? Math.round(
        (Date.parse(today) -
          Date.parse(new Date(i.dueDate).toISOString().slice(0, 10))) /
          86400000,
      )
    : -1;
  const partial = i.amountPaid > 0 && balance > 0;
  const code: "CANCELLED" | "DRAFT" | "PAID" | "OVERDUE" | "DUE" | "PENDING" =
    i.status === "CANCELLED"
      ? "CANCELLED"
      : i.status === "DRAFT"
        ? "DRAFT"
        : balance === 0
          ? "PAID"
          : days > 0
            ? "OVERDUE"
            : days === 0
              ? "DUE"
              : "PENDING";
  const label = {
    CANCELLED: "Void",
    DRAFT: "Draft",
    PAID: "Paid in full",
    OVERDUE: "Overdue",
    DUE: "Due today",
    PENDING: "Pending",
  }[code];
  const caption =
    partial && code !== "CANCELLED"
      ? "Partially paid" + (code === "PENDING" ? "" : " · " + label)
      : label;
  return { balance, days, code, label, caption, partial };
}
