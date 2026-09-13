"use client";

import { useState } from "react";
import { InvoiceStatus } from "@prisma/client";
import { updateInvoiceStatus, deleteInvoice, recordPayment } from "@/actions/billing/invoice.actions";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import Link from "next/link";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";

interface InvoiceDetailActionsProps {
  invoiceId: string;
  status: InvoiceStatus;
  totalAmount: number;
  amountPaid: number;
}

export default function InvoiceDetailActions({ invoiceId, status, totalAmount, amountPaid }: InvoiceDetailActionsProps) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(totalAmount - amountPaid);

  const handleUpdateStatus = async (newStatus: InvoiceStatus) => {
    setIsProcessing(true);
    try {
      const res = await updateInvoiceStatus(invoiceId, newStatus);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch (error) {
      toast.error("Failed to update status.");
    } finally {
      setIsProcessing(false);
    }
  };

  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleConfirmDelete = async () => {
    setIsProcessing(true);
    try {
      const res = await deleteInvoice(invoiceId);
      if (res.success) {
        toast.success(res.message);
        router.push("/dashboard/billing");
      } else {
        toast.error(res.message);
      }
    } catch (error) {
      toast.error("Failed to delete invoice.");
    } finally {
      setIsProcessing(false);
      setShowDeleteModal(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentAmount <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }
    if (paymentAmount > totalAmount - amountPaid) {
      toast.error("Amount cannot exceed the balance due");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await recordPayment(invoiceId, paymentAmount);
      if (res.success) {
        toast.success(res.message);
        setShowPaymentModal(false);
      } else {
        toast.error(res.message);
      }
    } catch (error) {
      toast.error("Failed to record payment.");
    } finally {
      setIsProcessing(false);
    }
  };

  const balanceDue = totalAmount - amountPaid;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <button
          onClick={() => window.print()}
          className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all"
        >
          Print / PDF
        </button>

        <Link
          href={`/dashboard/billing/${invoiceId}/edit`}
          className="px-5 py-3 bg-white/5 hover:bg-white/15 text-white/80 hover:text-white border border-white/10 text-xs font-black uppercase tracking-widest rounded-xl transition-all"
        >
          Edit Invoice
        </Link>

        {status === InvoiceStatus.DRAFT && (
          <button
            onClick={() => handleUpdateStatus(InvoiceStatus.SENT)}
            disabled={isProcessing}
            className="px-5 py-3 bg-blue-500/20 hover:bg-blue-500 text-blue-400 hover:text-white border border-blue-500/50 text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_0_15px_rgba(59,130,246,0.2)] disabled:opacity-50"
          >
            Mark as Sent
          </button>
        )}

        {(status === InvoiceStatus.SENT || status === InvoiceStatus.PARTIALLY_PAID || status === InvoiceStatus.OVERDUE) && balanceDue > 0 && (
          <button
            onClick={() => setShowPaymentModal(true)}
            disabled={isProcessing}
            className="px-5 py-3 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/50 text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)] disabled:opacity-50"
          >
            Record Payment
          </button>
        )}

        <button
          onClick={() => setShowDeleteModal(true)}
          disabled={isProcessing}
          className="px-5 py-3 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/30 text-xs font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
        >
          Delete
        </button>
      </div>

      <HeroConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Invoice"
        description="Are you sure you want to delete this invoice? Any linked tasks will be unbilled, and this cannot be undone."
        confirmText="Delete Invoice"
        isDanger={true}
        isLoading={isProcessing}
      />


      {showPaymentModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#131313] border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-sm animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-black uppercase tracking-widest text-emerald-400">
                Record Payment
              </h2>
              <button onClick={() => setShowPaymentModal(false)} className="text-white/40 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-6">
              <div>
                <label className="block text-[10px] text-white/40 font-black uppercase tracking-widest mb-2">
                  Amount Received (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  max={balanceDue}
                  required
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl py-4 px-4 text-white font-mono text-xl focus:border-emerald-500 outline-none transition-all"
                />
                <p className="text-xs text-white/40 font-mono mt-2 text-right">Balance Due: ₹{balanceDue.toLocaleString()}</p>
              </div>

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
                  {isProcessing ? "Processing..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
