"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { upsertAgencySettings } from "@/actions/billing/settings.actions";
import { CURRENCY_OPTIONS, parseFxRates } from "@/lib/currency";
import HeroSelect from "@/app/components/ui/HeroSelect";

interface AgencySettingsModalProps {
  initialSettings: any;
  onClose: () => void;
}

export default function AgencySettingsModal({ initialSettings, onClose }: AgencySettingsModalProps) {
  const initialRates = parseFxRates(initialSettings?.fxRates);

  const [formData, setFormData] = useState({
    companyName: initialSettings?.companyName || "MindZed Technologies",
    address: initialSettings?.address || "",
    taxId: initialSettings?.taxId || "",
    bankDetails: initialSettings?.bankDetails || "",
    intlBankDetails: initialSettings?.intlBankDetails || "",
    termsAndConditions: initialSettings?.termsAndConditions || "Payment is due within 15 days of issue.",
    defaultCurrency: initialSettings?.defaultCurrency || "INR",
    usdRate: initialRates.USD || 84.5,
    eurRate: initialRates.EUR || 91.0,
    gbpRate: initialRates.GBP || 107.0,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await upsertAgencySettings({
        companyName: formData.companyName,
        address: formData.address,
        taxId: formData.taxId,
        bankDetails: formData.bankDetails,
        intlBankDetails: formData.intlBankDetails,
        termsAndConditions: formData.termsAndConditions,
        defaultCurrency: formData.defaultCurrency,
        fxRates: {
          INR: 1,
          USD: Number(formData.usdRate) || 84.5,
          EUR: Number(formData.eurRate) || 91.0,
          GBP: Number(formData.gbpRate) || 107.0,
          AED: initialRates.AED || 23.0,
        },
      });
      if (res.success) {
        toast.success(res.message);
        onClose();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClasses = `
    mt-1 w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-xl py-3 px-4 text-sm text-white font-bold
    focus:border-red-500 outline-none transition-all placeholder:text-white/20
  `;
  const labelClasses = "block text-[10px] text-white/40 font-black uppercase tracking-widest mb-1";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#131313] border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
          <h2 className="text-xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            Agency &amp; Multi-Currency Config
          </h2>
          <button onClick={onClose} className="text-white/40 hover:text-white font-black text-xl transition-colors">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelClasses}>Company Name <span className="text-red-500">*</span></label>
              <input required value={formData.companyName} onChange={(e) => setFormData({ ...formData, companyName: e.target.value })} className={inputClasses} placeholder="Your Agency Name" />
            </div>

            <div>
              <HeroSelect
                id="defaultCurrency"
                name="defaultCurrency"
                label="Base Reporting Currency"
                defaultValue={formData.defaultCurrency}
                onChange={(val: string) => setFormData({ ...formData, defaultCurrency: val })}
                options={CURRENCY_OPTIONS}
              />
            </div>

            <div className="md:col-span-2 grid grid-cols-3 gap-4 p-4 rounded-2xl bg-black/30 border border-white/5">
              <div>
                <label className={labelClasses}>1 USD = INR (₹)</label>
                <input type="number" step="0.01" value={formData.usdRate} onChange={(e) => setFormData({ ...formData, usdRate: parseFloat(e.target.value) || 84.5 })} className={inputClasses} />
              </div>
              <div>
                <label className={labelClasses}>1 EUR = INR (₹)</label>
                <input type="number" step="0.01" value={formData.eurRate} onChange={(e) => setFormData({ ...formData, eurRate: parseFloat(e.target.value) || 91.0 })} className={inputClasses} />
              </div>
              <div>
                <label className={labelClasses}>1 GBP = INR (₹)</label>
                <input type="number" step="0.01" value={formData.gbpRate} onChange={(e) => setFormData({ ...formData, gbpRate: parseFloat(e.target.value) || 107.0 })} className={inputClasses} />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className={labelClasses}>Business Address</label>
              <textarea rows={2} value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className={inputClasses} placeholder="Full address for invoice header" />
            </div>

            <div className="md:col-span-2">
              <label className={labelClasses}>Tax / GST Identification Number</label>
              <input value={formData.taxId} onChange={(e) => setFormData({ ...formData, taxId: e.target.value })} className={inputClasses} placeholder="e.g. 22AAAAA0000A1Z5" />
            </div>

            <div>
              <label className={labelClasses}>Domestic Bank / UPI Details (INR)</label>
              <textarea rows={3} value={formData.bankDetails} onChange={(e) => setFormData({ ...formData, bankDetails: e.target.value })} className={inputClasses} placeholder="Bank Name:&#10;Account No:&#10;IFSC Code:" />
            </div>

            <div>
              <label className={labelClasses}>International Wire / SWIFT Details (USD)</label>
              <textarea rows={3} value={formData.intlBankDetails} onChange={(e) => setFormData({ ...formData, intlBankDetails: e.target.value })} className={inputClasses} placeholder="Beneficiary:&#10;SWIFT/BIC:&#10;Routing / Account:" />
            </div>

            <div className="md:col-span-2">
              <label className={labelClasses}>Default Terms &amp; Conditions</label>
              <textarea rows={3} value={formData.termsAndConditions} onChange={(e) => setFormData({ ...formData, termsAndConditions: e.target.value })} className={inputClasses} placeholder="Will be printed at the bottom of all invoices..." />
            </div>
          </div>

          <div className="flex gap-4 pt-4 border-t border-white/5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 bg-white/5 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all border border-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-4 bg-gradient-to-r from-red-600 to-rose-600 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl hover:from-red-500 hover:to-rose-500 transition-all shadow-[0_0_20px_rgba(239,68,68,0.3)] disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
