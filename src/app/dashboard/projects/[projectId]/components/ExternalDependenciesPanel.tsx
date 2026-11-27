"use client";

import { useState } from "react";
import { UserRole } from "@prisma/client";
import { createDependency, deleteDependency } from "@/actions/project/dependency.actions";
import toast from "react-hot-toast";
import { BasilAdd, MdiDeleteOutline } from "@/app/components/Svgs/svgs";
import HeroDatePicker from "@/app/components/ui/HeroDatePicker";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import HeroSelect from "@/app/components/ui/HeroSelect";
import { CURRENCY_OPTIONS, formatCurrency, getCurrencySymbol } from "@/lib/currency";

interface ExternalDependenciesPanelProps {
  projectId: string;
  userRole: UserRole;
  dependencies: any[];
}

export default function ExternalDependenciesPanel({ projectId, userRole, dependencies }: ExternalDependenciesPanelProps) {
  const isAdminOrManager = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    provider: "",
    cost: "",
    currency: "USD",
    billingCycle: "MONTHLY" as "ONE_TIME" | "MONTHLY" | "YEARLY",
    purchaseDate: "",
    nextRenewalDate: "",
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await createDependency({
        projectId,
        name: formData.name,
        provider: formData.provider || undefined,
        cost: parseFloat(formData.cost) || 0,
        currency: formData.currency,
        billingCycle: formData.billingCycle,
        purchaseDate: formData.purchaseDate || undefined,
        nextRenewalDate: formData.nextRenewalDate || undefined,
        notes: formData.notes || undefined,
      });

      if (res.success) {
        toast.success(res.message);
        setShowModal(false);
        setFormData({
          name: "",
          provider: "",
          cost: "",
          currency: "USD",
          billingCycle: "MONTHLY",
          purchaseDate: "",
          nextRenewalDate: "",
          notes: "",
        });
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to add dependency.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteDependency(deleteTarget.id, projectId);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to archive.");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const inputClasses = `
    w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-white text-sm font-bold
    focus:border-red-500 outline-none transition-all placeholder:text-white/20
  `;
  const labelClasses = "block text-[10px] text-white/40 font-black uppercase tracking-widest mb-1 mt-4";
  const symbol = getCurrencySymbol(formData.currency);

  return (
    <div className="bg-[#131313] p-6 rounded-3xl border border-white/5 shadow-2xl animate-in slide-in-from-bottom-8 duration-500">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-sm font-black uppercase tracking-[0.2em] text-red-500 flex items-center gap-2">
            External Dependencies
          </h2>
          <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">
            Domains, VPNs, Blobs, Cloud &amp; Third-Party APIs
          </p>
        </div>

        {isAdminOrManager && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border border-red-500/20"
          >
            <BasilAdd className="w-4 h-4" /> Add
          </button>
        )}
      </div>

      {dependencies.length === 0 ? (
        <div className="text-center py-8 bg-black/40 rounded-xl border border-white/5">
          <p className="text-[10px] text-white/30 uppercase font-black tracking-widest">No external dependencies tracked.</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
          {dependencies.map((dep) => {
            const isRenewingSoon =
              dep.nextRenewalDate &&
              new Date(dep.nextRenewalDate).getTime() - Date.now() < 30 * 24 * 60 * 60 * 1000;
            const depCurr = dep.currency || "INR";

            return (
              <div
                key={dep.id}
                className={`p-4 rounded-xl border transition-all ${
                  isRenewingSoon ? "bg-orange-500/10 border-orange-500/30" : "bg-black/40 border-white/5"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-white uppercase tracking-wider text-sm flex items-center gap-2">
                      {dep.name}
                      {isRenewingSoon && (
                        <span className="px-2 py-0.5 bg-orange-500 text-black text-[8px] font-black rounded-full animate-pulse">
                          RENEWAL SOON
                        </span>
                      )}
                    </h3>
                    <p className="text-[10px] text-white/40 font-mono mt-1">
                      {dep.provider ? `Provider: ${dep.provider}` : "External Tool"} • {dep.billingCycle || "ONE_TIME"}
                    </p>
                  </div>
                  <div className="text-right flex items-start gap-4">
                    <div>
                      <p className="font-mono font-bold text-emerald-400">
                        {formatCurrency(dep.cost, depCurr)}
                      </p>
                      {depCurr !== "INR" && dep.baseCost && (
                        <p className="text-[9px] font-mono text-white/40">
                          ≈ ₹{Math.round(dep.baseCost).toLocaleString("en-IN")}
                        </p>
                      )}
                      {dep.nextRenewalDate && (
                        <p className={`text-[9px] font-mono mt-1 ${isRenewingSoon ? "text-orange-400" : "text-white/40"}`}>
                          Renews: {new Date(dep.nextRenewalDate).toLocaleDateString("en-GB")}
                        </p>
                      )}
                    </div>
                    {isAdminOrManager && (
                      <button
                        onClick={() => setDeleteTarget({ id: dep.id, name: dep.name })}
                        title="Archive Dependency"
                        className="text-white/20 hover:text-red-500 transition-colors p-1 cursor-pointer"
                      >
                        <MdiDeleteOutline className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                {dep.notes && (
                  <div className="mt-3 pt-3 border-t border-white/5 text-[11px] text-white/60">
                    {dep.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ADD DEPENDENCY MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#131313] border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6 border-b border-white/5 pb-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-red-500">
                Track External Service / Cost
              </h2>
              <button onClick={() => setShowModal(false)} className="text-white/40 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <label className={labelClasses}>Service Name <span className="text-red-500">*</span></label>
              <input required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className={inputClasses} placeholder="e.g. Vercel Blob, VPN, Cloudflare Domain" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClasses}>Provider</label>
                  <input value={formData.provider} onChange={(e) => setFormData({ ...formData, provider: e.target.value })} className={inputClasses} placeholder="e.g. Vercel, AWS, GoDaddy" />
                </div>
                <div className="mt-4">
                  <HeroSelect
                    label="Currency"
                    value={formData.currency}
                    onChange={(v: any) => setFormData({ ...formData, currency: typeof v === "string" ? v : v?.target?.value })}
                    options={CURRENCY_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClasses}>Cost ({symbol}) <span className="text-red-500">*</span></label>
                  <input type="number" step="0.01" required value={formData.cost} onChange={(e) => setFormData({ ...formData, cost: e.target.value })} className={inputClasses} placeholder="0.00" />
                </div>
                <div className="mt-4">
                  <HeroSelect
                    label="Cycle"
                    value={formData.billingCycle}
                    onChange={(v: any) => setFormData({ ...formData, billingCycle: (typeof v === "string" ? v : v?.target?.value) as any })}
                    options={[
                      { value: "ONE_TIME", label: "One Time" },
                      { value: "MONTHLY", label: "Monthly" },
                      { value: "YEARLY", label: "Yearly" },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <HeroDatePicker
                  label="Purchase Date"
                  value={formData.purchaseDate}
                  onChange={(val) => setFormData({ ...formData, purchaseDate: val })}
                />
                <HeroDatePicker
                  label="Next Renewal Date"
                  value={formData.nextRenewalDate}
                  onChange={(val) => setFormData({ ...formData, nextRenewalDate: val })}
                />
              </div>

              <label className={labelClasses}>Notes / Reference</label>
              <textarea rows={2} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className={inputClasses} placeholder="Optional notes..." />

              <div className="flex gap-4 pt-8">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-4 bg-white/5 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all border border-white/10">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-4 bg-red-600 hover:bg-red-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_0_20px_rgba(239,68,68,0.3)] disabled:opacity-50">
                  {isSubmitting ? "Saving..." : "Add Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <HeroConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Archive Dependency"
        description={`Archive "${deleteTarget?.name}"? Financial history remains logged.`}
        confirmText="Archive Dependency"
        isDanger={true}
        isLoading={isDeleting}
      />
    </div>
  );
}
