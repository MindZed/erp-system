"use client";

import React from "react";
import Link from "next/link";
import { InvoiceStatus } from "@prisma/client";
import { formatCurrency } from "@/lib/currency";

interface ClientBillingTabProps {
  invoices: any[];
}

export default function ClientBillingTab({ invoices }: ClientBillingTabProps) {
  let outstandingBalance = 0;
  let totalBilled = 0;

  invoices.forEach((inv) => {
    const baseVal = inv.baseTotalAmount ?? inv.totalAmount ?? 0;
    totalBilled += baseVal;
    if (inv.status === InvoiceStatus.SENT || inv.status === InvoiceStatus.OVERDUE) {
      outstandingBalance += baseVal;
    }
  });

  return (
    <div className="space-y-6">
      {/* Metrics */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-zGrey-1 border border-zGrey-2 p-6 rounded-2xl shadow-xl flex flex-col justify-center">
          <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest block mb-1">Lifetime Value (INR Base)</span>
          <p className="text-2xl font-black text-white font-mono tracking-tighter">{formatCurrency(totalBilled, "INR")}</p>
        </div>
        <div className="bg-zGrey-1 border border-zGrey-2 p-6 rounded-2xl shadow-xl flex flex-col justify-center relative overflow-hidden">
          <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest block mb-1">Outstanding Balance (INR Base)</span>
          <p className={`text-2xl font-black font-mono tracking-tighter ${outstandingBalance > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
            {formatCurrency(outstandingBalance, "INR")}
          </p>
        </div>
      </div>

      {/* Invoice List */}
      <div className="bg-zGrey-1 border border-zGrey-2 p-6 rounded-2xl shadow-xl">
        <h3 className="text-sm font-black uppercase tracking-widest text-primaryRed mb-6 border-b border-zGrey-2 pb-3">Billing History</h3>
        
        {invoices.length === 0 ? (
          <p className="text-[12px] text-zGrey-3 font-bold uppercase italic text-center py-4">No invoices generated for this client.</p>
        ) : (
          <div className="space-y-3">
            {invoices.map((inv) => (
              <div key={inv.id} className="flex justify-between items-center p-4 bg-zBlack/40 rounded-xl border border-zGrey-2/30 hover:border-primaryRed/50 transition-all group">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black uppercase tracking-tight text-white group-hover:text-primaryRed transition-colors">
                      {inv.invoiceNumber}
                    </span>
                    <span className={`text-[8px] px-2 py-0.5 rounded font-black uppercase italic border ${
                      inv.status === 'PAID' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      inv.status === 'SENT' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      inv.status === 'OVERDUE' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                      'bg-zBlack text-white/60 border-zGrey-2'
                    }`}>
                      {inv.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-zGrey-3 font-mono">
                    {new Date(inv.issueDate).toLocaleDateString("en-GB")}
                  </span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-sm font-mono font-bold text-white">
                    {formatCurrency(inv.totalAmount, inv.currency || "INR")}
                  </span>
                  <Link href={`/dashboard/billing/${inv.id}`} className="text-[10px] bg-zGrey-1 border border-zGrey-2 px-3 py-1.5 rounded-lg font-black uppercase tracking-widest text-zGrey-3 hover:text-white hover:border-white/30 transition-all">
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
