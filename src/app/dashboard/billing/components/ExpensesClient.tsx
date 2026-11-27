"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ExpenseCategory, BillingCycle } from "@prisma/client";
import {
  createCompanyExpense,
  archiveCompanyExpense,
} from "@/actions/billing/expense.actions";
import { CURRENCY_OPTIONS, formatCurrency } from "@/lib/currency";
import CurrencyValue from "@/app/components/ui/CurrencyValue";
import HeroSelect from "@/app/components/ui/HeroSelect";
import HeroDatePicker from "@/app/components/ui/HeroDatePicker";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import toast from "react-hot-toast";

interface ExpensesClientProps {
  initialExpenses: any[];
  metrics: {
    totalMonthlyBurnBaseInr: number;
    totalUsdExpenses: number;
    totalInrExpenses: number;
    companyExpenseCount: number;
    projectDependencyCount: number;
    upcomingRenewals: any[];
  };
}

const formatEnum = (v: string) =>
  v
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");

export default function ExpensesClient({
  initialExpenses,
  metrics,
}: ExpensesClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    vendor: "",
    category: ExpenseCategory.SAAS_SUBSCRIPTION as ExpenseCategory,
    amount: "",
    currency: "USD",
    billingCycle: BillingCycle.MONTHLY as BillingCycle,
    expenseDate: new Date().toISOString().split("T")[0],
    nextRenewalDate: "",
    notes: "",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await createCompanyExpense({
        title: formData.title,
        vendor: formData.vendor || undefined,
        category: formData.category,
        amount: parseFloat(formData.amount) || 0,
        currency: formData.currency,
        billingCycle: formData.billingCycle,
        expenseDate: formData.expenseDate || undefined,
        nextRenewalDate: formData.nextRenewalDate || undefined,
        notes: formData.notes || undefined,
      });
      if (res.success) {
        toast.success(res.message);
        setShowModal(false);
        setFormData({
          title: "",
          vendor: "",
          category: ExpenseCategory.SAAS_SUBSCRIPTION,
          amount: "",
          currency: "USD",
          billingCycle: BillingCycle.MONTHLY,
          expenseDate: new Date().toISOString().split("T")[0],
          nextRenewalDate: "",
          notes: "",
        });
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to create expense.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);
    const res = await archiveCompanyExpense(archiveTarget.id);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.message);
    }
    setIsArchiving(false);
    setArchiveTarget(null);
  };

  const filteredExpenses = useMemo(() => {
    return initialExpenses.filter((exp) => {
      if (categoryFilter !== "ALL" && exp.category !== categoryFilter) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const title = (exp.title || "").toLowerCase();
        const vendor = (exp.vendor || "").toLowerCase();
        if (!title.includes(q) && !vendor.includes(q)) return false;
      }
      return true;
    });
  }, [initialExpenses, categoryFilter, searchTerm]);

  const formatDate = (dateVal: string | Date | null | undefined) => {
    if (!dateVal) return "—";
    const d = new Date(dateVal);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getDaysLeft = (dateVal: string | Date | null | undefined) => {
    if (!dateVal) return null;
    const now = new Date();
    const ren = new Date(dateVal);
    const diff = Math.ceil((ren.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <div className="space-y-6">
      {/* UPCOMING RENEWALS RADAR */}
      {metrics.upcomingRenewals && metrics.upcomingRenewals.length > 0 && (
        <section>
          <div className="bg-surface-card rounded-xl p-4 border border-border-subtle shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 mb-3 bg-surface-elevated/40 px-3 py-2 rounded-lg border border-border-subtle">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-status-danger animate-pulse" />
                <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-primary font-semibold">
                  Upcoming Renewals Radar
                </span>
                <span className="text-text-muted text-xs font-body-sm">
                  • Rolling 30-Day Critical Window
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-text-muted font-data-mono text-xs">
                <span className="material-symbols-outlined text-[14px]">event_repeat</span>
                <span>{metrics.upcomingRenewals.length} Scheduled Disbursements</span>
              </div>
            </div>

            {/* Radar Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {metrics.upcomingRenewals.map((r) => {
                const daysLeft = getDaysLeft(r.nextRenewalDate);
                const isUrgent = daysLeft !== null && daysLeft <= 7;
                return (
                  <div
                    key={`${r.source}-${r.id}`}
                    className="bg-surface-elevated rounded-lg p-3 flex flex-col justify-between border border-border-subtle hover:border-border-accent transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="font-headline-sm text-xs font-semibold text-text-primary truncate">
                          {r.name}
                        </div>
                        <div className="font-body-sm text-[11px] text-text-muted truncate">
                          {r.projectName ? `Project: ${r.projectName}` : r.provider || "Company Overhead"}
                        </div>
                      </div>
                      {daysLeft !== null && (
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-data-mono font-semibold whitespace-nowrap ${
                            isUrgent
                              ? "bg-status-danger/15 text-status-danger border border-status-danger/30"
                              : "bg-status-warning/15 text-status-warning border border-status-warning/30"
                          }`}
                        >
                          {daysLeft}d left
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between pt-2 bg-surface-panel/40 px-2 py-1 rounded border border-border-subtle">
                      <span className="font-data-mono text-xs font-semibold text-text-primary">
                        <CurrencyValue value={r.amount} currency={r.currency || "USD"} />
                      </span>
                      <span className="font-body-sm text-[11px] text-text-muted flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">credit_card</span> Auto
                      </span>
                    </div>

                    <div className="mt-2 text-[11px] font-data-mono text-text-muted flex items-center justify-between">
                      <span>Renews: {formatDate(r.nextRenewalDate)}</span>
                      <span className="text-status-success uppercase font-semibold text-[10px]">Active</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* KPI METRIC STRIP */}
      <div className="w-full bg-surface-card rounded-xl overflow-hidden border border-border-subtle shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border-subtle">
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Monthly Burn (Base INR)
            </span>
            <span className="material-symbols-outlined text-[18px] text-primary">account_balance_wallet</span>
          </div>
          <div className="mt-2.5">
            <span className="font-display text-[26px] leading-tight text-text-primary font-semibold">
              <CurrencyValue value={metrics.totalMonthlyBurnBaseInr} currency="INR" />
            </span>
          </div>
          <span className="font-body-sm text-[11px] text-text-muted mt-1.5">
            Company + Project Infrastructure
          </span>
        </div>

        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              USD Spend Pool
            </span>
            <span className="material-symbols-outlined text-[18px] text-status-success">cloud</span>
          </div>
          <div className="mt-2.5">
            <span className="font-display text-[26px] leading-tight text-status-success font-semibold">
              <CurrencyValue value={metrics.totalUsdExpenses} currency="USD" />
            </span>
          </div>
          <span className="font-body-sm text-[11px] text-text-muted mt-1.5">
            VPNs, Blobs, Cloud, AI APIs
          </span>
        </div>

        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Domestic INR Spend
            </span>
            <span className="material-symbols-outlined text-[18px] text-text-muted">receipt</span>
          </div>
          <div className="mt-2.5">
            <span className="font-display text-[26px] leading-tight text-text-primary font-semibold">
              <CurrencyValue value={metrics.totalInrExpenses} currency="INR" />
            </span>
          </div>
          <span className="font-body-sm text-[11px] text-text-muted mt-1.5">
            Domestic vendors &amp; utilities
          </span>
        </div>

        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              30-Day Renewals
            </span>
            <span className="material-symbols-outlined text-[18px] text-status-warning">schedule</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-display text-[26px] leading-tight text-text-primary font-semibold">
              {metrics.upcomingRenewals?.length || 0}
            </span>
            <span className="font-body-sm text-[11px] text-text-muted">services</span>
          </div>
          <span className="font-body-sm text-[11px] text-status-success mt-1.5 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            Ledger balanced
          </span>
        </div>
      </div>

      {/* TOOLBAR & CONTROLS */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-surface-card p-3 rounded-xl border border-border-subtle shadow-sm">
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <div className="relative w-full">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search expenses by service or vendor..."
              className="w-full h-[38px] pl-9 pr-3 rounded-lg bg-surface-panel text-text-primary placeholder:text-text-muted font-body-md text-xs border border-border-subtle focus:border-border-accent focus:outline-none transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Category Filter */}
          <div className="flex items-center gap-1.5 bg-surface-panel border border-border-subtle px-2.5 py-1 rounded-lg text-xs">
            <span className="text-text-muted font-medium">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-text-primary text-xs focus:outline-none cursor-pointer font-medium"
            >
              <option value="ALL" className="bg-surface-elevated text-text-primary">
                All Categories
              </option>
              {Object.values(ExpenseCategory).map((cat) => (
                <option key={cat} value={cat} className="bg-surface-elevated text-text-primary">
                  {formatEnum(cat)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="h-9 px-4 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm shadow-action-red/20 shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* PRIMARY EXPENSE TABLE */}
      <div className="w-full bg-surface-panel rounded-xl overflow-hidden border border-border-subtle shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-xs border-collapse whitespace-nowrap">
            <thead className="bg-surface-card/80 text-text-muted font-body-sm text-[11px] uppercase tracking-wider h-10 select-none border-b border-border-subtle">
              <tr>
                <th className="px-4 font-semibold text-text-secondary">SERVICE / VENDOR</th>
                <th className="px-4 font-semibold text-text-secondary">CATEGORY</th>
                <th className="px-4 font-semibold text-text-secondary">CYCLE</th>
                <th className="px-4 font-semibold text-text-secondary text-right">NATIVE COST</th>
                <th className="px-4 font-semibold text-text-secondary text-right">BASE (INR)</th>
                <th className="px-4 font-semibold text-text-secondary">NEXT RENEWAL</th>
                <th className="px-4 font-semibold text-text-secondary text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-text-secondary">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-text-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[32px] text-text-muted">
                        account_balance_wallet
                      </span>
                      <p className="text-xs font-medium text-text-primary">No expense records found.</p>
                      <p className="text-[11px] text-text-muted">
                        Click &quot;Add Expense&quot; to log recurring SaaS, cloud, or VPN subscriptions.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => (
                  <tr
                    key={exp.id}
                    className="hover:bg-surface-card/60 transition-colors group cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-col min-w-0 max-w-[240px]">
                        <span className="font-headline-sm text-text-primary font-semibold text-xs leading-tight truncate">
                          {exp.title}
                        </span>
                        <span className="font-body-sm text-[11px] text-text-muted truncate">
                          {exp.vendor || "Direct Vendor"}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-elevated text-text-secondary font-body-sm text-[11px] border border-border-subtle">
                        {formatEnum(exp.category)}
                      </span>
                    </td>

                    <td className="px-4 py-3 font-data-mono text-[11px] text-text-muted uppercase">
                      {exp.billingCycle}
                    </td>

                    <td className="px-4 py-3 text-right font-data-mono text-xs font-semibold text-text-primary">
                      <CurrencyValue value={exp.amount} currency={exp.currency || "USD"} />
                    </td>

                    <td className="px-4 py-3 text-right font-data-mono text-xs text-text-secondary">
                      <CurrencyValue value={exp.baseAmount || 0} currency="INR" />
                    </td>

                    <td className="px-4 py-3 font-data-mono text-[11px] text-text-muted">
                      {formatDate(exp.nextRenewalDate)}
                    </td>

                    <td
                      className="px-4 py-3 text-center whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setArchiveTarget({ id: exp.id, title: exp.title })}
                        title="Archive Expense"
                        className="p-1 text-text-muted hover:text-status-danger hover:bg-surface-elevated rounded transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD EXPENSE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-surface-panel border border-border-subtle p-6 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5 border-b border-border-subtle pb-3">
              <h2 className="font-display text-base font-semibold text-text-primary">
                Log Company Expense
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-text-muted hover:text-text-primary p-1 rounded"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Service / Tool Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Vercel Enterprise, Cloudflare SSL"
                  className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Vendor / Provider
                </label>
                <input
                  type="text"
                  value={formData.vendor}
                  onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                  placeholder="e.g. Vercel Inc, Cloudflare Inc"
                  className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value as ExpenseCategory })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                  >
                    {Object.values(ExpenseCategory).map((cat) => (
                      <option key={cat} value={cat}>
                        {formatEnum(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Billing Cycle
                  </label>
                  <select
                    value={formData.billingCycle}
                    onChange={(e) =>
                      setFormData({ ...formData, billingCycle: e.target.value as BillingCycle })
                    }
                    className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                  >
                    {Object.values(BillingCycle).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Amount *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none font-data-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Currency
                  </label>
                  <select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none font-data-mono"
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Expense Date
                  </label>
                  <input
                    type="date"
                    value={formData.expenseDate}
                    onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Next Renewal Date
                  </label>
                  <input
                    type="date"
                    value={formData.nextRenewalDate}
                    onChange={(e) => setFormData({ ...formData, nextRenewalDate: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Billing terms, login email, card used..."
                  className="w-full p-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg text-xs text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HeroConfirmModal for Archiving */}
      {archiveTarget && (
        <HeroConfirmModal
          isOpen={true}
          title="Archive Expense"
          description={`Are you sure you want to archive "${archiveTarget.title}"? It will be removed from active monthly burn calculation.`}
          confirmText="Archive Expense"
          isDanger={true}
          isLoading={isArchiving}
          onConfirm={handleConfirmArchive}
          onClose={() => setArchiveTarget(null)}
        />
      )}
    </div>
  );
}
