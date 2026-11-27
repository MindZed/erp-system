// src/app/dashboard/billing/expenses/page.tsx

import React from "react";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCompanyExpenses, getExpenseAndRenewalMetrics } from "@/actions/billing/expense.actions";
import ExpensesClient from "../components/ExpensesClient";

export default async function ExpensesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    redirect("/dashboard");
  }

  const [expenses, metrics] = await Promise.all([
    getCompanyExpenses(false),
    getExpenseAndRenewalMetrics(),
  ]);

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16">
      {/* Top Level Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 font-body-sm text-[11px] text-text-muted mb-1">
            <Link href="/dashboard/billing" className="hover:text-text-primary transition-colors">
              Finance
            </Link>
            <span>/</span>
            <span className="text-text-primary font-medium">Company Expenses</span>
          </div>
          <div className="relative inline-block">
            <h1 className="font-display text-[28px] leading-[34px] font-semibold text-text-primary tracking-tight">
              Company Expenses
            </h1>
            <div className="w-10 h-[3px] bg-primary-container mt-1.5 rounded-full" />
          </div>
          <p className="font-body-md text-xs text-text-secondary mt-1 max-w-2xl">
            Track recurring infrastructure spend, software subscriptions, vendor renewals, and team tooling.
          </p>
        </div>

        {/* Back Link */}
        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <Link
            href="/dashboard/billing"
            className="h-9 px-3.5 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Invoices Ledger</span>
          </Link>
        </div>
      </div>

      {/* Main Expenses Client with Radar, KPI strip, and Table */}
      <ExpensesClient initialExpenses={expenses} metrics={metrics} />
    </div>
  );
}
