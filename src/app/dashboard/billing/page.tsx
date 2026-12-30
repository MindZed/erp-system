import {indiaDay} from "@/lib/billing/status";
// src/app/dashboard/billing/page.tsx

import React from "react";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { getAllInvoices } from "@/actions/billing/invoice.actions";
import { getAgencySettings } from "@/actions/billing/settings.actions";
import { getExpenseAndRenewalMetrics } from "@/actions/billing/expense.actions";
import InvoiceSummaryCards from "./components/InvoiceSummaryCards";
import InvoiceTable from "./components/InvoiceTable";
import BillingHeaderActions from "./components/BillingHeaderActions";
import { parseFxRates } from "@/lib/currency";

export default async function BillingDashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    redirect("/dashboard");
  }

  const [invoices, settings, expenseMetrics] = await Promise.all([
    getAllInvoices(),
    getAgencySettings(),
    getExpenseAndRenewalMetrics(),
  ]);

  const rates = parseFxRates(settings?.fxRates);

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16">
      <form method="get" action="/api/billing/gst" className="flex flex-wrap gap-3 items-center text-sm text-zinc-300">
        <label>GST sales review <input className="rounded-lg p-2 bg-zinc-900" type="month" name="month" defaultValue={indiaDay().slice(0,7)} required/></label>
        <button className="rounded-lg bg-white/10 px-3 py-2">Download CSV</button>
        <span className="text-xs">By invoice date · excludes drafts · review before filing</span>
      </form>
      {/* Top Header Title Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
        <div>
          <div className="flex items-center gap-1.5 mb-1 font-body-sm text-[11px] text-text-muted">
            <span>Finance</span>
            <span>/</span>
            <span className="text-text-primary font-medium">Invoices &amp; Billing</span>
          </div>
          <div className="relative inline-block">
            <h1 className="font-display font-semibold text-[28px] leading-[34px] text-text-primary tracking-tight">
              Invoices &amp; Billing
            </h1>
            <div className="w-10 h-[3px] bg-primary-container rounded-full mt-1.5" />
          </div>
          <p className="font-body-md text-xs text-text-secondary mt-1 max-w-2xl">
            Manage multi-currency client receivables, statutory tax breakdowns, and payment reconciliation.
          </p>
        </div>

        <BillingHeaderActions initialSettings={settings} />
      </div>

      {/* Unified Financial Summary Bar (Top 5-metric strip) */}
      <InvoiceSummaryCards invoices={invoices} expenseMetrics={expenseMetrics} />

      {/* FX Rate Strip (Compact pill bar) */}
      <div className="flex flex-wrap items-center justify-between bg-surface-panel rounded-lg px-3.5 py-2 border border-border-subtle text-text-secondary font-body-sm text-xs shadow-sm gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-primary">
            <span className="material-symbols-outlined text-[16px]">lock</span>
            <span className="font-medium text-text-primary text-xs">
              Agency Conversion Anchors:
            </span>
          </div>
          <div className="flex items-center gap-2 font-data-mono text-[11px]">
            <span className="bg-surface-elevated px-2 py-0.5 rounded text-text-primary border border-border-subtle">
              1 USD = ₹{(rates.USD || 84.5).toFixed(2)} INR
            </span>
            <span className="text-text-muted">•</span>
            <span className="bg-surface-elevated px-2 py-0.5 rounded text-text-primary border border-border-subtle">
              1 EUR = ₹{(rates.EUR || 91.0).toFixed(2)} INR
            </span>
            <span className="text-text-muted">•</span>
            <span className="bg-surface-elevated px-2 py-0.5 rounded text-text-primary border border-border-subtle">
              1 GBP = ₹{(rates.GBP || 107.0).toFixed(2)} INR
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-text-muted font-body-sm text-[11px]">
          <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
          <span>GSTIN {settings?.taxId || "not configured"}</span>
        </div>
      </div>

      {/* Main Ledger Card Area */}
      <InvoiceTable invoices={invoices} />
    </div>
  );
}
