"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ExpenseCategory, BillingCycle } from "@prisma/client";
import { createCompanyExpense, archiveCompanyExpense } from "@/actions/billing/expense.actions";
import { CURRENCY_OPTIONS, formatCurrency } from "@/lib/currency";
import HeroSelect from "@/app/components/ui/HeroSelect";
import HeroDatePicker from "@/app/components/ui/HeroDatePicker";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import toast from "react-hot-toast";
import { BasilAdd, MdiDeleteOutline } from "@/app/components/Svgs/svgs";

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

export default function ExpensesClient({ initialExpenses, metrics }: ExpensesClientProps) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<{ id: string; title: string } | null>(null);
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

  const inputClasses =
    "mt-1 w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-sm text-white font-bold focus:border-amber-500 outline-none transition-all placeholder:text-white/20";
  const labelClasses = "block text-[10px] text-white/40 font-black uppercase tracking-widest mb-1";

  return (
    <div className="space-y-8">
      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">Normalized Monthly Burn</p>
          <p className="text-3xl font-black font-mono text-amber-400">
            ₹{metrics.totalMonthlyBurnBaseInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-white/30 mt-2 uppercase tracking-wider">Company + Project Infra</p>
        </div>
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">USD Spend Pool</p>
          <p className="text-3xl font-black font-mono text-emerald-400">
            ${metrics.totalUsdExpenses.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-white/30 mt-2 uppercase tracking-wider">VPN, Blobs, Cloud, AI</p>
        </div>
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">INR Spend Pool</p>
          <p className="text-3xl font-black font-mono text-white">
            ₹{metrics.totalInrExpenses.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-white/30 mt-2 uppercase tracking-wider">Domestic Vendors</p>
        </div>
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] shadow-2xl">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">30-Day Renewals Due</p>
          <p className="text-3xl font-black font-mono text-red-400">
            {metrics.upcomingRenewals.length}
          </p>
          <p className="text-[10px] text-white/30 mt-2 uppercase tracking-wider">Action Required Soon</p>
        </div>
      </div>

      {/* RENEWAL RADAR */}
      {metrics.upcomingRenewals.length > 0 && (
        <div className="bg-orange-500/5 border border-orange-500/20 rounded-[2rem] p-6">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-orange-400 mb-4">
            Renewal Radar (Next 30 Days)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {metrics.upcomingRenewals.map((r) => (
              <div key={`${r.source}-${r.id}`} className="bg-black/40 border border-orange-500/20 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <p className="text-xs font-black text-white uppercase">{r.name}</p>
                  <p className="text-[10px] text-white/40 mt-0.5">
                    {r.projectName ? `Project: ${r.projectName}` : r.provider || "Company Overhead"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-mono font-bold text-orange-400">{formatCurrency(r.amount, r.currency)}</p>
                  <p className="text-[9px] font-mono text-white/50">
                    {new Date(r.nextRenewalDate).toLocaleDateString("en-GB")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIONS BAR */}
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-black uppercase tracking-[0.2em] text-white/60">
          Active Expense Records ({initialExpenses.length})
        </h2>
        <button
          onClick={() => setShowModal(true)}
          className="bg-gradient-to-r from-amber-500 to-orange-600 text-xs text-white py-3 px-6 rounded-xl hover:from-amber-400 hover:to-orange-500 transition-all flex items-center gap-2 font-black uppercase tracking-widest shadow-[0_0_20px_rgba(245,158,11,0.3)]"
        >
          <BasilAdd className="h-5 w-5" /> Log Expense
        </button>
      </div>

      {/* TABLE */}
      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 rounded-[2rem] overflow-hidden shadow-2xl">
        {initialExpenses.length === 0 ? (
          <div className="p-16 text-center text-white/40 text-xs font-black uppercase tracking-widest italic">
            No company expenses recorded yet. Click &quot;Log Expense&quot; to track VPNs, Domains, Blobs, or SaaS tools.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/5">
              <thead className="bg-black/40 text-[10px] uppercase font-black tracking-widest text-white/40">
                <tr>
                  <th className="px-6 py-5 text-left">Service / Vendor</th>
                  <th className="px-6 py-5 text-left">Category</th>
                  <th className="px-6 py-5 text-left">Cycle</th>
                  <th className="px-6 py-5 text-right">Native Cost</th>
                  <th className="px-6 py-5 text-right">Base (INR)</th>
                  <th className="px-6 py-5 text-left">Next Renewal</th>
                  <th className="px-6 py-5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {initialExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-5">
                      <p className="text-sm font-black text-white uppercase">{exp.title}</p>
                      <p className="text-[10px] text-white/40 font-mono">{exp.vendor || "Direct"}</p>
                    </td>
                    <td className="px-6 py-5">
                      <span className="px-3 py-1 rounded-md bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-wider text-white/70">
                        {formatEnum(exp.category)}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-[10px] font-black uppercase tracking-wider text-white/60">
                      {exp.billingCycle}
                    </td>
                    <td className="px-6 py-5 text-right font-mono font-bold text-emerald-400">
                      {formatCurrency(exp.amount, exp.currency)}
                    </td>
                    <td className="px-6 py-5 text-right font-mono text-xs text-white/60">
                      ₹{exp.baseAmount?.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-5 text-xs font-mono text-white/50">
                      {exp.nextRenewalDate ? new Date(exp.nextRenewalDate).toLocaleDateString("en-GB") : "--"}
                    </td>
                    <td className="px-6 py-5 text-center">
                      <button
                        onClick={() => setArchiveTarget({ id: exp.id, title: exp.title })}
                        title="Archive Expense"
                        className="p-2 bg-black/40 border border-white/10 rounded-xl text-white/50 hover:text-red-400 hover:border-red-500/30 transition-all"
                      >
                        <MdiDeleteOutline className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD EXPENSE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#131313] border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 border-b border-white/5 pb-4">
              <h2 className="text-lg font-black uppercase tracking-widest text-amber-400">
                Log Company Expense
              </h2>
              <button onClick={() => setShowModal(false)} className="text-white/40 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className={labelClasses}>Expense Title <span className="text-red-500">*</span></label>
                <input required value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={inputClasses} placeholder="e.g. Vercel Pro + Blob, Mullvad VPN, Cloudflare Domain" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClasses}>Vendor / Provider</label>
                  <input value={formData.vendor} onChange={(e) => setFormData({ ...formData, vendor: e.target.value })} className={inputClasses} placeholder="e.g. Vercel, Resend, AWS" />
                </div>
                <div>
                  <HeroSelect
                    id="category"
                    name="category"
                    label="Category"
                    defaultValue={formData.category}
                    onChange={(val: string) => setFormData({ ...formData, category: val as ExpenseCategory })}
                    options={Object.values(ExpenseCategory).map((c) => ({ value: c, label: formatEnum(c) }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <HeroSelect
                    id="currency"
                    name="currency"
                    label="Currency"
                    defaultValue={formData.currency}
                    onChange={(val: string) => setFormData({ ...formData, currency: val })}
                    options={CURRENCY_OPTIONS}
                  />
                </div>
                <div>
                  <label className={labelClasses}>Amount <span className="text-red-500">*</span></label>
                  <input type="number" step="0.01" min="0.01" required value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} className={inputClasses} placeholder="20.00" />
                </div>
                <div>
                  <HeroSelect
                    id="billingCycle"
                    name="billingCycle"
                    label="Cycle"
                    defaultValue={formData.billingCycle}
                    onChange={(val: string) => setFormData({ ...formData, billingCycle: val as BillingCycle })}
                    options={Object.values(BillingCycle).map((b) => ({ value: b, label: formatEnum(b) }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <HeroDatePicker
                  label="Expense Date"
                  value={formData.expenseDate}
                  onChange={(val) => setFormData({ ...formData, expenseDate: val })}
                />
                <HeroDatePicker
                  label="Next Renewal Date"
                  value={formData.nextRenewalDate}
                  onChange={(val) => setFormData({ ...formData, nextRenewalDate: val })}
                />
              </div>

              <div>
                <label className={labelClasses}>Notes</label>
                <textarea rows={2} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className={inputClasses} placeholder="Account email or invoice reference..." />
              </div>

              <div className="flex gap-4 pt-4 border-t border-white/5">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3.5 bg-white/5 text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-white/10">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-3.5 bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50">
                  {isSubmitting ? "Saving..." : "Record Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <HeroConfirmModal
        isOpen={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        title="Archive Expense"
        description={`Archive "${archiveTarget?.title}"? Historical ledger figures remain logged in audit history.`}
        confirmText="Archive Expense"
        isDanger={true}
        isLoading={isArchiving}
      />
    </div>
  );
}
