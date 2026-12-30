"use client";

import { useState } from "react";
import { InvoiceStatus } from "@prisma/client";
import { updateInvoiceStatus, deleteInvoice, recordPayment } from "@/actions/billing/invoice.actions";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import Link from "next/link";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import HeroSelect from "@/app/components/ui/HeroSelect";
import { formatCurrency, getCurrencySymbol } from "@/lib/currency";

interface InvoiceDetailActionsProps {
  invoiceId: string;
  status: InvoiceStatus;
  totalAmount: number;
  amountPaid: number;
  currency?: string;
}

export default function InvoiceDetailActions({
  invoiceId,
  status,
  totalAmount,
  amountPaid,
  currency = "INR",
}: InvoiceDetailActionsProps) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(Math.max(0, totalAmount - amountPaid));
  const [receiptKey,setReceiptKey]=useState("");
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [paymentReference, setPaymentReference] = useState("");
  const [showVoidModal, setShowVoidModal] = useState(false);

  const symbol = getCurrencySymbol(currency);

  const handleUpdateStatus = async (newStatus: InvoiceStatus) => {
    setIsProcessing(true);
    try {
      const res = await updateInvoiceStatus(invoiceId, newStatus);
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to update status.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmVoid = async () => {
    setIsProcessing(true);
    try {
      const res = await deleteInvoice(invoiceId, "Voided via Billing Detail");
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to void invoice.");
    } finally {
      setIsProcessing(false);
      setShowVoidModal(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentAmount <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }
    if (paymentAmount > balanceDue) {
      toast.error("Amount cannot exceed the balance due");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await recordPayment(invoiceId, paymentAmount, paymentMethod, paymentReference,undefined,receiptKey,new FormData(e.currentTarget as HTMLFormElement));
      if (res.success) {
        toast.success(res.message);
        setShowPaymentModal(false);
        setPaymentReference("");
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to record payment.");
    } finally {
      setIsProcessing(false);
    }
  };

  const balanceDue = Math.max(0, Math.round(totalAmount*100)-Math.round(amountPaid*100))/100;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <a href={"/api/billing/"+invoiceId+"/pdf"} target="_blank" rel="noopener" className="px-4 py-3 rounded-lg bg-white/10 text-sm">Print / Open A4</a>
        <a href={"/api/billing/"+invoiceId+"/pdf?download"} className="px-4 py-3 rounded-lg bg-white/10 text-sm">Download PDF</a>

        {status === InvoiceStatus.DRAFT && <span className="text-xs text-zinc-400">Final number and date assigned on issue (IST).</span>}
        {status === InvoiceStatus.DRAFT && (
          <Link
            href={`/dashboard/billing/${invoiceId}/edit`}
            className="px-5 py-3 bg-white/5 hover:bg-white/15 text-white/80 hover:text-white border border-white/10 text-xs font-black uppercase tracking-widest rounded-xl transition-all"
          >
            Edit Invoice
          </Link>
        )}

        {status === InvoiceStatus.DRAFT && (
          <button
            onClick={() => handleUpdateStatus(InvoiceStatus.SENT)}
            disabled={isProcessing}
            className="px-5 py-3 bg-blue-500/20 hover:bg-blue-500 text-blue-400 hover:text-white border border-blue-500/50 text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_0_15px_rgba(59,130,246,0.2)] disabled:opacity-50"
          >
            Issue invoice
          </button>
        )}

        {(status === InvoiceStatus.SENT || status === InvoiceStatus.PARTIALLY_PAID || status === InvoiceStatus.OVERDUE) && balanceDue > 0 && (
          <button
            onClick={() => {setPaymentAmount(balanceDue);setReceiptKey(crypto.randomUUID());setShowPaymentModal(true)}}
            disabled={isProcessing}
            className="px-5 py-3 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/50 text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)] disabled:opacity-50"
          >
            Record payment
          </button>
        )}

        {status !== InvoiceStatus.CANCELLED && amountPaid===0 && status!==InvoiceStatus.PAID && (
          <button
            onClick={() => setShowVoidModal(true)}
            disabled={isProcessing}
            className="px-5 py-3 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/30 text-xs font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
          >
            Void Invoice
          </button>
        )}
      </div>

      <HeroConfirmModal
        isOpen={showVoidModal}
        onClose={() => setShowVoidModal(false)}
        onConfirm={handleConfirmVoid}
        title="Void Invoice"
        description="Voiding marks this invoice as CANCELLED while keeping its sequential number permanently preserved for audit compliance. Linked tasks will become unbilled."
        confirmText="Void Invoice"
        isDanger={true}
        isLoading={isProcessing}
      />

      {showPaymentModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#131313] border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-black uppercase tracking-widest text-emerald-400">
                Log Client Payment ({currency})
              </h2>
              <button onClick={() => setShowPaymentModal(false)} className="text-white/40 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-5">
              <div>
                <label className="block text-[10px] text-white/40 font-black uppercase tracking-widest mb-2">
                  Amount Received ({symbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  max={balanceDue}
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl py-4 px-4 text-white font-mono text-xl focus:border-emerald-500 outline-none transition-all"
                />
                <p className="text-xs text-white/40 font-mono mt-2 text-right">
                  Balance Due: {formatCurrency(balanceDue, currency)}
                </p>
              </div>

              <div>
                <HeroSelect
                  label="Settlement Method"
                  value={paymentMethod}
                  onChange={(v: any) => setPaymentMethod(typeof v === "string" ? v : v?.target?.value)}
                  options={[
                    { value: "BANK_TRANSFER", label: "Bank Transfer / NEFT / IMPS" },
                    { value: "UPI", label: "Direct UPI Transfer" },
                    { value: "WIRE_SWIFT", label: "International Wire / SWIFT" },
                    { value: "CASH_CHEQUE", label: "Cash / Cheque" },
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] text-white/40 font-black uppercase tracking-widest mb-2">
                  Transaction / UTR / Wire Reference
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="e.g. UTR 4129850192 / Wire Ref"
                  className="w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-white text-sm font-mono focus:border-emerald-500 outline-none"
                />
              </div>

              <label className="block text-xs text-zinc-300">Private payment proof (optional) · PDF, JPG or PNG up to 5 MB
                <input type="file" name="proof" accept="image/jpeg,image/png,application/pdf" className="block mt-2 w-full file:bg-white/10 file:p-2"/>
              </label>
              <div className="flex gap-4 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="flex-1 py-4 bg-white/5 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all border border-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50"
                >
                  {isProcessing ? "Logging..." : "Confirm Receipt"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
