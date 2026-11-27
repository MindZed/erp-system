"use client";

import React from "react";
import { InvoiceStatus } from "@prisma/client";
import Link from "next/link";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import { formatCurrency } from "@/lib/currency";

const invoiceColorMap: Record<string, HeroChipColor> = {
  PAID: "success",
  SENT: "accent",
  OVERDUE: "danger",
  DRAFT: "default",
  PARTIALLY_PAID: "warning",
  CANCELLED: "default",
};

interface BillingOverviewPanelProps {
  invoices: any[];
  totalQuoted: number;
  totalUnbilled: number;
  currency?: string;
}

export default function BillingOverviewPanel({
  invoices,
  totalQuoted,
  currency = "INR",
}: BillingOverviewPanelProps) {
  let totalBilled = 0;
  let totalCollected = 0;

  invoices.forEach((inv) => {
    if (inv.status === InvoiceStatus.CANCELLED) return;
    totalBilled += inv.totalAmount;
    if (inv.status === InvoiceStatus.PAID) {
      totalCollected += inv.totalAmount;
    } else if (inv.amountPaid > 0) {
      totalCollected += inv.amountPaid;
    }
  });

  const billedPercentage = totalQuoted > 0 ? Math.min((totalBilled / totalQuoted) * 100, 100) : 0;
  const collectedPercentage = totalBilled > 0 ? Math.min((totalCollected / totalBilled) * 100, 100) : 0;

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 md:p-8 rounded-[2.5rem] shadow-2xl mb-10 mt-10 transition-all hover:border-white/10">
      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-500 drop-shadow-[0_0_10px_rgba(52,211,153,0.3)]">
          Financial Control Panel ({currency})
        </h2>
        <Link
          href="/dashboard/billing/new"
          className="text-[9px] font-black uppercase tracking-widest text-emerald-400 border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 rounded-lg hover:bg-emerald-500/20 hover:text-white transition-all shadow-[0_0_10px_rgba(52,211,153,0.2)]"
        >
          Dispatch Invoice
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-black/40 border border-white/5 p-6 rounded-2xl flex flex-col items-center text-center">
          <span className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2">Total Quoted</span>
          <span className="text-2xl font-mono font-black text-white">{formatCurrency(totalQuoted, currency)}</span>
        </div>
        <div className="bg-black/40 border border-white/5 p-6 rounded-2xl flex flex-col items-center text-center relative overflow-hidden">
          <span className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2">Total Billed</span>
          <span className="text-2xl font-mono font-black text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.3)]">{formatCurrency(totalBilled, currency)}</span>
          <div className="absolute bottom-0 left-0 h-1 bg-amber-400" style={{ width: `${billedPercentage}%` }} />
        </div>
        <div className="bg-black/40 border border-white/5 p-6 rounded-2xl flex flex-col items-center text-center relative overflow-hidden">
          <span className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2">Collected</span>
          <span className="text-2xl font-mono font-black text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.3)]">{formatCurrency(totalCollected, currency)}</span>
          <div className="absolute bottom-0 left-0 h-1 bg-emerald-400" style={{ width: `${collectedPercentage}%` }} />
        </div>
      </div>

      <div>
        <h3 className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-4 border-b border-white/5 pb-2">Recent Dispatches</h3>
        {invoices.length === 0 ? (
          <p className="text-[10px] text-white/30 uppercase font-black tracking-widest italic text-center py-6">No invoices have been dispatched for this project.</p>
        ) : (
          <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar pr-2">
            {invoices
              .slice()
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((inv) => (
                <div key={inv.id} className="flex justify-between items-center bg-black/40 hover:bg-white/5 border border-white/5 hover:border-white/10 p-4 rounded-xl transition-all">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono font-bold">{inv.invoiceNumber}</span>
                    <HeroChip color={invoiceColorMap[inv.status] || "default"} variant="soft" size="sm">
                      {inv.status}
                    </HeroChip>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono font-bold text-white/80">
                      {formatCurrency(inv.totalAmount, inv.currency || currency)}
                    </span>
                    <Link href={`/dashboard/billing/${inv.id}`} className="text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors">
                      View
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
