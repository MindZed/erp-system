"use client";

import React from "react";
import { InvoiceStatus } from "@prisma/client";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface InvoiceSummaryCardsProps {
  invoices: any[];
  expenseMetrics?: {
    totalMonthlyBurnBaseInr: number;
    totalUsdExpenses: number;
    upcomingRenewals: any[];
  };
}

export default function InvoiceSummaryCards({
  invoices,
  expenseMetrics,
}: InvoiceSummaryCardsProps) {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let totalRevenueInr = 0;
  let outstandingInr = 0;
  let overdueInr = 0;
  let collectedThisMonthInr = 0;
  let overdueCount = 0;
  let pendingCount = 0;

  invoices.forEach((inv) => {
    const baseAmt =
      inv.baseTotalAmount ?? inv.totalAmount * (inv.exchangeRateToBase || 1);

    if (inv.status === InvoiceStatus.PAID) {
      totalRevenueInr += baseAmt;
      const paidDate = inv.paidAt
        ? new Date(inv.paidAt)
        : new Date(inv.updatedAt);
      if (
        paidDate.getMonth() === currentMonth &&
        paidDate.getFullYear() === currentYear
      ) {
        collectedThisMonthInr += baseAmt;
      }
    } else if (
      inv.status === InvoiceStatus.SENT ||
      inv.status === InvoiceStatus.OVERDUE ||
      inv.status === InvoiceStatus.PARTIALLY_PAID
    ) {
      const ratio =
        inv.totalAmount > 0
          ? Math.max(0, inv.totalAmount - (inv.amountPaid || 0)) /
            inv.totalAmount
          : 1;
      const baseBalance = baseAmt * ratio;
      outstandingInr += baseBalance;
      pendingCount += 1;

      if (inv.status === InvoiceStatus.OVERDUE) {
        overdueInr += baseBalance;
        overdueCount += 1;
      }
    }
  });

  const monthlyBurn = expenseMetrics?.totalMonthlyBurnBaseInr || 0;
  const usdSpend = expenseMetrics?.totalUsdExpenses || 0;

  return (
    <div className="bg-surface-card rounded-xl p-4 border border-border-subtle shadow-md mb-4">
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 divide-y md:divide-y-0 md:divide-x divide-border-subtle">
        {/* Metric 1: Total Revenue (Base) */}
        <div className="flex flex-col justify-between md:px-2 pt-2 md:pt-0 first:pl-0">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Total Revenue (Base)
            </span>
            <span className="material-symbols-outlined text-[16px] text-status-success">
              trending_up
            </span>
          </div>
          <div className="my-2">
            <span className="font-display text-[22px] leading-tight text-text-primary font-semibold tracking-tight">
              <CurrencyValue value={totalRevenueInr} currency="INR" />
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-body-sm text-[11px]">
            <span className="font-data-mono text-status-success font-medium">
              Reconciled
            </span>
            <span className="text-text-muted">• FY 2026-27</span>
          </div>
        </div>

        {/* Metric 2: Collected This Month */}
        <div className="flex flex-col justify-between md:px-3 pt-3 md:pt-0">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Collected This Month
            </span>
            <span className="material-symbols-outlined text-[16px] text-status-info">
              payments
            </span>
          </div>
          <div className="my-2">
            <span className="font-display text-[22px] leading-tight text-text-primary font-semibold tracking-tight">
              <CurrencyValue value={collectedThisMonthInr} currency="INR" />
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-body-sm text-[11px]">
            <span className="font-data-mono text-text-secondary">
              ~${Math.round(collectedThisMonthInr / 84.5).toLocaleString()} USD
            </span>
          </div>
        </div>

        {/* Metric 3: Outstanding Receivables */}
        <div className="flex flex-col justify-between md:px-3 pt-3 md:pt-0">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Outstanding Receivables
            </span>
            <span className="material-symbols-outlined text-[16px] text-status-warning">
              schedule
            </span>
          </div>
          <div className="my-2">
            <span className="font-display text-[22px] leading-tight text-text-primary font-semibold tracking-tight">
              <CurrencyValue value={outstandingInr} currency="INR" />
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-body-sm text-[11px]">
            <span className="font-data-mono text-status-warning font-medium">
              {pendingCount} Invoices
            </span>
            <span className="text-text-muted">pending settlement</span>
          </div>
        </div>

        {/* Metric 4: Overdue Balance */}
        <div className="flex flex-col justify-between md:px-3 pt-3 md:pt-0">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Overdue Balance
            </span>
            <span className="material-symbols-outlined text-[16px] text-status-danger">
              error_outline
            </span>
          </div>
          <div className="my-2">
            <span className="font-display text-[22px] leading-tight text-status-danger font-semibold tracking-tight">
              <CurrencyValue value={overdueInr} currency="INR" />
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-body-sm text-[11px]">
            <span className="font-data-mono text-status-danger font-medium">
              {overdueCount} Overdue
            </span>
            <span className="text-text-muted">• requires follow-up</span>
          </div>
        </div>

        {/* Metric 5: Cloud & SaaS Burn */}
        <div className="flex flex-col justify-between md:px-3 pt-3 md:pt-0 last:pr-0">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Monthly Infra Burn
            </span>
            <span className="material-symbols-outlined text-[16px] text-secondary">
              cloud
            </span>
          </div>
          <div className="my-2">
            <span className="font-display text-[22px] leading-tight text-text-primary font-semibold tracking-tight">
              <CurrencyValue value={monthlyBurn} currency="INR" />
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-body-sm text-[11px]">
            <span className="font-data-mono text-text-secondary">
              ${usdSpend.toFixed(0)} USD
            </span>
            <span className="text-text-muted">• SaaS subscriptions</span>
          </div>
        </div>
      </div>
    </div>
  );
}
