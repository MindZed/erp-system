"use client";

import React from "react";
import { InvoiceStatus } from "@prisma/client";
import Link from "next/link";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface BillingOverviewPanelProps {
  invoices: any[];
  totalQuoted: number;
  totalUnbilled: number;
  currency?: string;
  projectId?: string;
}

export default function BillingOverviewPanel({
  invoices,
  totalQuoted,
  currency = "INR",
  projectId,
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

  const formatDate = (date?: Date | null) => {
    if (!date) return "---";
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="bg-surface-card border border-border-subtle p-5 rounded-xl shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-border-subtle mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-status-success" />
          <h2 className="font-headline-sm text-headline-sm font-semibold text-text-primary">
            Financial Ledger &amp; Invoices
          </h2>
          <span className="font-data-mono text-[11px] text-text-muted px-2 py-0.5 rounded bg-surface-panel border border-border-subtle">
            {currency} Base
          </span>
        </div>
        <Link
          href={`/dashboard/billing/new${projectId ? `?projectId=${projectId}` : ""}`}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-surface-elevated hover:bg-surface-panel border border-border-subtle text-text-secondary hover:text-text-primary text-[12px] font-medium transition-colors"
        >
          <span className="material-symbols-outlined text-[15px]">add</span>
          <span>Create Invoice</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        <div className="bg-surface-panel border border-border-subtle p-3.5 rounded-lg flex flex-col">
          <span className="text-[10px] text-text-muted font-label-sm uppercase tracking-wider font-semibold mb-1">
            Total Quoted
          </span>
          <span className="font-data-mono font-semibold text-lg text-text-primary">
            <CurrencyValue value={totalQuoted} currency={currency} />
          </span>
        </div>

        <div className="bg-surface-panel border border-border-subtle p-3.5 rounded-lg flex flex-col relative overflow-hidden">
          <span className="text-[10px] text-text-muted font-label-sm uppercase tracking-wider font-semibold mb-1">
            Total Billed
          </span>
          <span className="font-data-mono font-semibold text-lg text-text-primary">
            <CurrencyValue value={totalBilled} currency={currency} />
          </span>
          <div className="w-full bg-surface-elevated h-1 rounded-full mt-2 overflow-hidden">
            <div className="bg-action-red h-full rounded-full transition-all" style={{ width: `${billedPercentage}%` }} />
          </div>
        </div>

        <div className="bg-surface-panel border border-border-subtle p-3.5 rounded-lg flex flex-col relative overflow-hidden">
          <span className="text-[10px] text-text-muted font-label-sm uppercase tracking-wider font-semibold mb-1">
            Collected
          </span>
          <span className="font-data-mono font-semibold text-lg text-status-success">
            <CurrencyValue value={totalCollected} currency={currency} />
          </span>
          <div className="w-full bg-surface-elevated h-1 rounded-full mt-2 overflow-hidden">
            <div className="bg-status-success h-full rounded-full transition-all" style={{ width: `${collectedPercentage}%` }} />
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-label-sm text-[10px] uppercase tracking-wider font-semibold text-text-muted mb-3">
          Recent Invoices
        </h3>
        {invoices.length === 0 ? (
          <div className="p-6 text-center rounded-lg bg-surface-panel border border-border-subtle">
            <p className="text-xs text-text-muted">No invoices generated for this project yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-border-subtle border border-border-subtle rounded-lg overflow-hidden">
            {invoices.slice(0, 4).map((inv) => (
              <div
                key={inv.id}
                className="p-3 bg-surface-panel flex items-center justify-between text-xs hover:bg-surface-elevated transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="font-data-mono text-text-primary font-medium">
                    {inv.invoiceNumber || `INV-${inv.id.slice(-6).toUpperCase()}`}
                  </span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase ${
                      inv.status === "PAID"
                        ? "text-status-success bg-status-success/10"
                        : inv.status === "SENT"
                        ? "text-status-info bg-status-info/10"
                        : "text-text-muted bg-surface-card"
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-data-mono text-text-muted text-[11px]">
                    {formatDate(inv.createdAt)}
                  </span>
                  <span className="font-data-mono font-medium text-text-primary">
                    <CurrencyValue value={inv.totalAmount} currency={currency} />
                  </span>
                  <Link
                    href={`/dashboard/billing/${inv.id}`}
                    className="text-text-muted hover:text-text-primary"
                    title="View Invoice"
                  >
                    <span className="material-symbols-outlined text-[16px]">launch</span>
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
