"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InvoiceStatus } from "@prisma/client";
import { deleteInvoice } from "@/actions/billing/invoice.actions";
import toast from "react-hot-toast";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import { formatCurrency } from "@/lib/currency";

const invoiceStatusColorMap: Record<InvoiceStatus, HeroChipColor> = {
  DRAFT: "default",
  SENT: "accent",
  PARTIALLY_PAID: "warning",
  PAID: "success",
  OVERDUE: "danger",
  CANCELLED: "default",
};

interface InvoiceTableProps {
  invoices: any[];
}

export default function InvoiceTable({ invoices }: InvoiceTableProps) {
  const router = useRouter();
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<{ id: string; invoiceNumber: string } | null>(null);

  const handleConfirmVoid = async () => {
    if (!voidTarget) return;
    setVoidingId(voidTarget.id);
    try {
      const res = await deleteInvoice(voidTarget.id, "Voided from Billing Registry");
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to void invoice.");
    } finally {
      setVoidingId(null);
      setVoidTarget(null);
    }
  };

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 shadow-2xl overflow-hidden rounded-[2rem]">
      {invoices.length === 0 ? (
        <div className="p-12 text-center text-white/40 text-[10px] font-black uppercase tracking-widest italic">
          No invoices generated yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/5">
            <thead className="bg-black/40 text-[10px] text-white/40 uppercase font-black tracking-widest border-b border-white/10">
              <tr>
                <th className="px-6 py-5 text-left">Invoice No.</th>
                <th className="px-6 py-5 text-left">Client</th>
                <th className="px-6 py-5 text-left">Project</th>
                <th className="px-6 py-5 text-left">Date / Due</th>
                <th className="px-6 py-5 text-left">Status</th>
                <th className="px-6 py-5 text-right">Total Amount</th>
                <th className="px-6 py-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-5 text-xs font-bold text-white tracking-wider font-mono">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-6 py-5 text-xs font-bold text-white/80">
                    {inv.client?.name || "Unknown"}
                    {inv.client?.isArchived && (
                      <span className="ml-2 text-[9px] text-white/40 border border-white/10 px-1.5 py-0.5 rounded uppercase">
                        Archived
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-5 text-xs font-bold text-white/80 max-w-[200px] truncate">
                    {inv.project?.name || "Unknown"}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] text-white/60 font-mono">
                        {new Date(inv.issueDate).toLocaleDateString("en-GB")}
                      </span>
                      {inv.dueDate && (
                        <span className="text-[9px] text-white/40 font-mono">
                          Due: {new Date(inv.dueDate).toLocaleDateString("en-GB")}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <HeroChip
                      color={invoiceStatusColorMap[inv.status as InvoiceStatus] || "default"}
                      variant="soft"
                    >
                      {inv.status.replace("_", " ")}
                    </HeroChip>
                  </td>
                  <td className="px-6 py-5 text-right font-mono text-sm font-bold text-white">
                    <span className="text-[9px] text-white/40 mr-2 font-sans">{inv.currency || "INR"}</span>
                    {formatCurrency(inv.totalAmount, inv.currency || "INR")}
                  </td>
                  <td className="px-6 py-5 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Link
                        href={`/dashboard/billing/${inv.id}`}
                        title="View Invoice"
                        className="px-3 py-1.5 bg-black/40 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/70 rounded-lg hover:text-white hover:border-white/30 hover:bg-white/5 transition-all"
                      >
                        View
                      </Link>
                      {inv.status !== InvoiceStatus.CANCELLED && (
                        <>
                          <Link
                            href={`/dashboard/billing/${inv.id}/edit`}
                            title="Edit Invoice"
                            className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 text-[9px] font-black uppercase tracking-widest text-blue-400 rounded-lg hover:text-white hover:bg-blue-500 hover:border-blue-500 transition-all"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setVoidTarget({ id: inv.id, invoiceNumber: inv.invoiceNumber })}
                            disabled={voidingId === inv.id}
                            title="Void Invoice"
                            className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-[9px] font-black uppercase tracking-widest text-red-400 rounded-lg hover:text-white hover:bg-red-500 hover:border-red-500 transition-all disabled:opacity-50"
                          >
                            {voidingId === inv.id ? "..." : "Void"}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <HeroConfirmModal
        isOpen={!!voidTarget}
        onClose={() => setVoidTarget(null)}
        onConfirm={handleConfirmVoid}
        title="Void Invoice"
        description={`Void invoice ${voidTarget?.invoiceNumber}? It will be marked CANCELLED (sequential record preserved for audit compliance) and linked tasks will return to unbilled status.`}
        confirmText="Void Invoice"
        isDanger={true}
        isLoading={!!voidingId}
      />
    </div>
  );
}
