"use client";

import React from "react";
import { InvoiceStatus } from "@prisma/client";

interface InvoiceSummaryCardsProps {
  invoices: any[];
}

export default function InvoiceSummaryCards({ invoices }: InvoiceSummaryCardsProps) {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let totalRevenue = 0;
  let outstanding = 0;
  let overdue = 0;
  let collectedThisMonth = 0;

  invoices.forEach((inv) => {
    // Total Revenue (all time collected)
    if (inv.status === InvoiceStatus.PAID) {
      totalRevenue += inv.totalAmount;
      
      const paidDate = inv.paidAt ? new Date(inv.paidAt) : new Date(inv.updatedAt);
      if (paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear) {
        collectedThisMonth += inv.totalAmount;
      }
    }
    // Outstanding (Sent, Overdue)
    else if (inv.status === InvoiceStatus.SENT || inv.status === InvoiceStatus.OVERDUE) {
      outstanding += inv.totalAmount;
      if (inv.status === InvoiceStatus.OVERDUE) {
        overdue += inv.totalAmount;
      }
    }
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-emerald-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-emerald-400/70 transition-colors">Total Revenue</h3>
        <p className="text-3xl font-black text-white font-mono tracking-tighter group-hover:text-emerald-400 transition-colors">
          ₹{totalRevenue.toLocaleString()}
        </p>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-blue-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-blue-400/70 transition-colors">Collected This Month</h3>
        <p className="text-3xl font-black text-white font-mono tracking-tighter group-hover:text-blue-400 transition-colors">
          ₹{collectedThisMonth.toLocaleString()}
        </p>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-orange-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-orange-400/70 transition-colors">Outstanding</h3>
        <p className="text-3xl font-black text-white font-mono tracking-tighter group-hover:text-orange-400 transition-colors">
          ₹{outstanding.toLocaleString()}
        </p>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-red-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-red-500/70 transition-colors">Overdue</h3>
        <p className="text-3xl font-black text-white font-mono tracking-tighter group-hover:text-red-500 transition-colors">
          ₹{overdue.toLocaleString()}
        </p>
      </div>
    </div>
  );
}
