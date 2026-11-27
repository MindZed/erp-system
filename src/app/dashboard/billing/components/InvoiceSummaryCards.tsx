"use client";

import React from "react";
import { InvoiceStatus } from "@prisma/client";

interface InvoiceSummaryCardsProps {
  invoices: any[];
  expenseMetrics?: {
    totalMonthlyBurnBaseInr: number;
    totalUsdExpenses: number;
    upcomingRenewals: any[];
  };
}

export default function InvoiceSummaryCards({ invoices, expenseMetrics }: InvoiceSummaryCardsProps) {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let totalRevenueInr = 0;
  let outstandingInr = 0;
  let overdueInr = 0;
  let collectedThisMonthInr = 0;

  invoices.forEach((inv) => {
    const baseAmt = inv.baseTotalAmount ?? inv.totalAmount * (inv.exchangeRateToBase || 1);
    if (inv.status === InvoiceStatus.PAID) {
      totalRevenueInr += baseAmt;
      const paidDate = inv.paidAt ? new Date(inv.paidAt) : new Date(inv.updatedAt);
      if (paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear) {
        collectedThisMonthInr += baseAmt;
      }
    } else if (
      inv.status === InvoiceStatus.SENT ||
      inv.status === InvoiceStatus.OVERDUE ||
      inv.status === InvoiceStatus.PARTIALLY_PAID
    ) {
      const ratio = inv.totalAmount > 0 ? Math.max(0, inv.totalAmount - inv.amountPaid) / inv.totalAmount : 1;
      const baseBalance = baseAmt * ratio;
      outstandingInr += baseBalance;
      if (inv.status === InvoiceStatus.OVERDUE) {
        overdueInr += baseBalance;
      }
    }
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5 mb-10">
      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-emerald-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-emerald-400/70 transition-colors">
          Total Revenue (Base INR)
        </h3>
        <p className="text-2xl font-black text-white font-mono tracking-tighter group-hover:text-emerald-400 transition-colors">
          ₹{Math.round(totalRevenueInr).toLocaleString("en-IN")}
        </p>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-blue-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-blue-400/70 transition-colors">
          Collected This Month
        </h3>
        <p className="text-2xl font-black text-white font-mono tracking-tighter group-hover:text-blue-400 transition-colors">
          ₹{Math.round(collectedThisMonthInr).toLocaleString("en-IN")}
        </p>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-orange-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-orange-400/70 transition-colors">
          Outstanding
        </h3>
        <p className="text-2xl font-black text-white font-mono tracking-tighter group-hover:text-orange-400 transition-colors">
          ₹{Math.round(outstandingInr).toLocaleString("en-IN")}
        </p>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-red-500/30 group">
        <h3 className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 group-hover:text-red-500/70 transition-colors">
          Overdue
        </h3>
        <p className="text-2xl font-black text-white font-mono tracking-tighter group-hover:text-red-500 transition-colors">
          ₹{Math.round(overdueInr).toLocaleString("en-IN")}
        </p>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl border border-amber-500/15 p-6 rounded-[2rem] shadow-2xl transition-all hover:border-amber-500/40 group">
        <h3 className="text-[10px] text-amber-400/80 font-black uppercase tracking-widest mb-2">
          Monthly Burn (Infra)
        </h3>
        <p className="text-2xl font-black text-amber-400 font-mono tracking-tighter">
          ₹{(expenseMetrics?.totalMonthlyBurnBaseInr || 0).toLocaleString("en-IN")}
        </p>
        <p className="text-[9px] text-white/40 font-mono mt-1">
          USD Spend: ${expenseMetrics?.totalUsdExpenses?.toFixed(2) || "0.00"}
        </p>
      </div>
    </div>
  );
}
