"use client";

import React, { useState } from "react";
import Link from "next/link";
import { InvoiceStatus } from "@prisma/client";
import { deleteInvoice } from "@/actions/billing/invoice.actions";
import toast from "react-hot-toast";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import HeroTooltip from "@/app/components/ui/HeroTooltip";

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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; invoiceNumber: string } | null>(null);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    try {
      const res = await deleteInvoice(deleteTarget.id);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch (e) {
      toast.error("Failed to delete invoice.");
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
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
                <th className="px-6 py-5 text-right">Amount (₹)</th>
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
                    ₹{inv.totalAmount.toLocaleString()}
                  </td>
                  <td className="px-6 py-5 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <HeroTooltip content="View Invoice">
                        <Link
                          href={`/dashboard/billing/${inv.id}`}
                          className="px-3 py-1.5 bg-black/40 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/70 rounded-lg hover:text-white hover:border-white/30 hover:bg-white/5 transition-all"
                        >
                          View
                        </Link>
                      </HeroTooltip>
                      <HeroTooltip content="Edit Invoice">
                        <Link
                          href={`/dashboard/billing/${inv.id}/edit`}
                          className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 text-[9px] font-black uppercase tracking-widest text-blue-400 rounded-lg hover:text-white hover:bg-blue-500 hover:border-blue-500 transition-all"
                        >
                          Edit
                        </Link>
                      </HeroTooltip>
                      <HeroTooltip content="Delete Invoice">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: inv.id, invoiceNumber: inv.invoiceNumber })}
                          disabled={deletingId === inv.id}
                          className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-[9px] font-black uppercase tracking-widest text-red-400 rounded-lg hover:text-white hover:bg-red-500 hover:border-red-500 transition-all disabled:opacity-50"
                        >
                          {deletingId === inv.id ? "..." : "Delete"}
                        </button>
                      </HeroTooltip>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Luxury Confirmation Modal */}
      <HeroConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Invoice"
        description={`Are you sure you want to delete invoice ${deleteTarget?.invoiceNumber}? Any associated tasks will be unbilled, and this action cannot be undone.`}
        confirmText="Delete Invoice"
        isDanger={true}
        isLoading={!!deletingId}
      />
    </div>
  );
}

