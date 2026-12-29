import { paymentState, type InvoiceAmounts } from "@/lib/billing/status";
export default function PaymentBadge({ invoice }: { invoice: InvoiceAmounts }) {
  const { code, caption, days } = paymentState(invoice);
  const style =
    code === "PAID"
      ? "bg-emerald-500/15 text-emerald-300"
      : code === "PENDING"
        ? "bg-amber-500/15 text-amber-300"
        : code === "OVERDUE" || code === "DUE"
          ? "bg-red-500/15 text-red-300"
          : "bg-white/10 text-zinc-300";
  return (
    <span className={"px-2 py-1 rounded text-xs font-semibold " + style}>
      {caption}
      {code === "OVERDUE" ? " · " + days + "d" : ""}
    </span>
  );
}
