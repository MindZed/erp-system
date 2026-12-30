"use client";

import { useState } from "react";
import GstFields, {readGST} from "./GstFields";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { updateInvoice } from "@/actions/billing/invoice.actions";
import { BasilAdd, MdiDeleteOutline } from "@/app/components/Svgs/svgs";
import HeroSelect from "@/app/components/ui/HeroSelect";
import HeroDatePicker from "@/app/components/ui/HeroDatePicker";
import { CURRENCY_OPTIONS, formatCurrency, getCurrencySymbol } from "@/lib/currency";

interface EditInvoiceClientProps {
  origin:string;
  invoice: any;
  availableTasks: any[];
}

interface CustomLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export default function EditInvoiceClient({ origin, invoice, availableTasks }: EditInvoiceClientProps) {
  const router = useRouter();

  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>(
    invoice.tasks?.map((t: any) => t.id) || []
  );

  const [customLineItems, setCustomLineItems] = useState<CustomLineItem[]>(
    invoice.lineItems?.map((li: any) => ({
      id: li.id,
      description: li.description,
      quantity: li.quantity,
      unitPrice: li.unitPrice,
    })) || []
  );

  const [currency, setCurrency] = useState<string>(invoice.currency || "INR");
  const [discountAmount, setDiscountAmount] = useState<number>(invoice.discountAmount || 0);
  const [taxType, setTaxType] = useState<"NONE" | "CGST_SGST" | "IGST">(
    invoice.gstEnabled ? (invoice.taxType === "IGST" ? "IGST" : "CGST_SGST") : "NONE"
  );
  const [cgstRate, setCgstRate] = useState<number>(invoice.cgstRate ?? 9);
  const [sgstRate, setSgstRate] = useState<number>(invoice.sgstRate ?? 9);
  const [igstRate, setIgstRate] = useState<number>(invoice.igstRate ?? 18);
  const [dueDate, setDueDate] = useState<string>(
    invoice.dueDate ? new Date(invoice.dueDate).toISOString().split("T")[0] : ""
  );
  const [notes, setNotes] = useState<string>(invoice.notes || "");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const symbol = getCurrencySymbol(currency);

  const handleTaskToggle = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((tId) => tId !== id) : [...prev, id]
    );
  };

  const addCustomLineItem = () => {
    setCustomLineItems([
      ...customLineItems,
      { id: Date.now().toString(), description: "", quantity: 1, unitPrice: 0 },
    ]);
  };

  const removeCustomLineItem = (id: string) => {
    setCustomLineItems(customLineItems.filter((item) => item.id !== id));
  };

  const updateCustomLineItem = (id: string, field: keyof CustomLineItem, value: any) => {
    setCustomLineItems(
      customLineItems.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const [reverse,setReverse]=useState<boolean>(invoice.gstDetails?.reverse ?? false);
  const gstItems=Array.from(new Set([
    ...availableTasks.filter(t=>selectedTaskIds.includes(t.id)).map(t=>String(t.name).trim()),
    ...customLineItems.map(t=>t.description.trim())
  ].filter(Boolean)));
  const tasksSubtotal = availableTasks
    .filter((t) => selectedTaskIds.includes(t.id))
    .reduce((sum, t) => sum + (t.price || 0), 0);

  const customItemsSubtotal = customLineItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );

  const subtotal = tasksSubtotal + customItemsSubtotal;
  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const cgstAmount = !reverse && taxType === "CGST_SGST" ? (taxableAmount * cgstRate) / 100 : 0;
  const sgstAmount = !reverse && taxType === "CGST_SGST" ? (taxableAmount * sgstRate) / 100 : 0;
  const igstAmount = !reverse && taxType === "IGST" ? (taxableAmount * igstRate) / 100 : 0;
  const totalAmount = taxableAmount + cgstAmount + sgstAmount + igstAmount;
  const balanceDue = totalAmount - (invoice.amountPaid || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedTaskIds.length === 0 && customLineItems.length === 0) {
      toast.error("Please select at least one task or add a custom line item.");
      return;
    }

    for (const item of customLineItems) {
      if (!item.description.trim()) {
        toast.error("Custom line items must have a description.");
        return;
      }
      if (item.quantity <= 0 || item.unitPrice <= 0) {
        toast.error("Quantity and Unit Price must be greater than 0.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const res = await updateInvoice({
        gstDetails: taxType==="NONE"?undefined:readGST(e.currentTarget as HTMLFormElement,gstItems,reverse),
        billingAddress: String(new FormData(e.currentTarget as HTMLFormElement).get("billingAddress") ?? ""),
        invoiceId: invoice.id,
        clientId: invoice.clientId,
        taskIds: selectedTaskIds,
        customLineItems: customLineItems.map(({ description, quantity, unitPrice }) => ({
          description,
          quantity,
          unitPrice,
        })),
        currency,
        discountAmount,
        taxType,
        gstEnabled: taxType !== "NONE",
        cgstRate,
        sgstRate,
        igstRate,
        dueDate: dueDate || undefined,
        notes,

      });

      if (res.success) {
        toast.success(res.message);
        router.push(`/dashboard/billing/${invoice.id}`);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClasses = `
    mt-1 w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-4 px-5 text-sm text-white font-bold
    focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)]
    [color-scheme:dark]
  `;
  const labelClasses = "block text-[10px] text-white/40 font-black uppercase tracking-widest mb-1";

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-4xl bg-[#131313]/80 backdrop-blur-xl p-6 md:p-10 rounded-[2rem] border border-white/5 shadow-2xl space-y-10"
    >
      {/* 1. INVOICE OVERVIEW */}
      <div className="bg-black/40 p-6 rounded-2xl border border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">
            Editing Invoice
          </span>
          <h2 className="text-2xl font-black font-mono text-white mt-1">
            {invoice.invoiceNumber}
          </h2>
          <p className="text-xs text-white/60 mt-1">
            Client: <span className="text-white font-bold">{invoice.client?.name}</span> • Project: <span className="text-white font-bold">{invoice.project?.name}</span>
          </p>
        </div>

        <div className="flex gap-4">
          <div className="w-36">
            <HeroSelect
              label="Currency"
              value={currency}
              onChange={(val: any) => setCurrency(typeof val === "string" ? val : val?.target?.value)}
              options={CURRENCY_OPTIONS}
            />
          </div>

        </div>
      </div>

      {/* 2. TASK SELECTION */}
      <div className="space-y-8">
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            1. Billable Project Tasks
          </h3>

          {availableTasks.length === 0 ? (
            <div className="p-6 bg-black/40 border border-white/10 rounded-2xl text-center text-[10px] text-white/40 uppercase font-black tracking-widest">
              No tasks available for this project.
            </div>
          ) : (
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {availableTasks.map((task) => {
                const isSelected = selectedTaskIds.includes(task.id);
                return (
                  <div
                    key={task.id}
                    onClick={() => handleTaskToggle(task.id)}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer select-none ${
                      isSelected
                        ? "bg-red-500/10 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]"
                        : "bg-black/40 border-white/5 hover:border-white/20 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-5 h-5 rounded flex items-center justify-center border transition-all ${
                          isSelected
                            ? "bg-red-500 border-red-400 text-white"
                            : "bg-transparent border-white/20"
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white uppercase tracking-wider">{task.name}</p>
                        <p className="text-[9px] text-white/40 font-mono">{task.status}</p>
                      </div>
                    </div>
                    <span className="font-mono text-emerald-400 font-bold">
                      {formatCurrency(task.price, currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. AD-HOC LINE ITEMS */}
        <div>
          <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-2">
            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
              2. Ad-Hoc Line Items
            </h3>
            <button
              type="button"
              onClick={addCustomLineItem}
              className="text-[10px] text-red-500 hover:text-white uppercase tracking-widest font-black flex items-center gap-1 transition-colors"
            >
              <BasilAdd className="w-4 h-4" /> Add Item
            </button>
          </div>

          {customLineItems.length === 0 ? (
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">
              No custom line items. Use &quot;Add Item&quot; above to add hosting, domains, or other ad-hoc costs.
            </p>
          ) : (
            <div className="space-y-4">
              {customLineItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-4 items-center bg-black/40 p-4 rounded-xl border border-white/5"
                >
                  <div className="col-span-12 md:col-span-5">
                    <label className="block text-[9px] text-white/40 uppercase tracking-widest mb-1">Description</label>
                    <input
                      required
                      value={item.description}
                      onChange={(e) => updateCustomLineItem(item.id, "description", e.target.value)}
                      className="w-full bg-transparent border-b border-white/10 py-2 text-sm text-white focus:border-red-500 outline-none transition-all"
                      placeholder="e.g. 1 Year Hosting"
                    />
                  </div>
                  <div className="col-span-6 md:col-span-3">
                    <label className="block text-[9px] text-white/40 uppercase tracking-widest mb-1">Qty</label>
                    <input
                      type="number"
                      step="1"
                      required
                      value={item.quantity}
                      onChange={(e) => updateCustomLineItem(item.id, "quantity", parseFloat(e.target.value) || 0)}
                      className="w-full bg-transparent border-b border-white/10 py-2 text-sm text-white focus:border-red-500 outline-none transition-all"
                    />
                  </div>
                  <div className="col-span-5 md:col-span-3">
                    <label className="block text-[9px] text-white/40 uppercase tracking-widest mb-1">Unit Price ({symbol})</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={item.unitPrice}
                      onChange={(e) => updateCustomLineItem(item.id, "unitPrice", parseFloat(e.target.value) || 0)}
                      className="w-full bg-transparent border-b border-white/10 py-2 text-sm text-white focus:border-red-500 outline-none transition-all"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeCustomLineItem(item.id)}
                      className="text-white/20 hover:text-red-500 transition-colors pt-4"
                    >
                      <MdiDeleteOutline className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <label className="block text-sm text-white/80">Client billing address
        <textarea  name="billingAddress" required={taxType!=="NONE"} maxLength={400} defaultValue={invoice.billingAddress ?? invoice.client?.address ?? ""} rows={3}
          placeholder="Street, city, state, PIN and country" className="mt-2 block w-full rounded-xl border border-white/15 bg-black/30 p-3 text-white"/>
        <span className="text-xs text-zinc-400">Printed on this invoice. Defaults to the client profile address.</span>
      </label>
      {/* 4. TAX & DISCOUNTS */}
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            3. Tax &amp; Discounts
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-black/40 p-6 rounded-2xl border border-white/5 mb-6">
            <div>
              <label className={labelClasses}>Flat Discount ({symbol})</label>
              <input
                type="number"
                step="0.01"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                className={inputClasses}
                placeholder="0.00"
              />
              <p className="text-[9px] text-white/40 mt-2 uppercase tracking-widest">Applied before Tax</p>
            </div>

            <div className="space-y-4">
              <HeroSelect
                label="Tax Structure"
                value={taxType}
                onChange={(val: any) => setTaxType((typeof val === "string" ? val : val?.target?.value) as any)}
                options={[
                  { value: "NONE", label: "No Tax (Export / Exempt)" },
                  { value: "CGST_SGST", label: "Intra-State GST (CGST + SGST)" },
                  { value: "IGST", label: "Inter-State GST (IGST)" },
                ]}
              />

              {taxType === "CGST_SGST" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClasses}>CGST (%)</label>
                    <input type="number" step="0.1" value={cgstRate} onChange={(e) => setCgstRate(parseFloat(e.target.value) || 0)} className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 text-sm text-white font-bold outline-none" />
                  </div>
                  <div>
                    <label className={labelClasses}>SGST (%)</label>
                    <input type="number" step="0.1" value={sgstRate} onChange={(e) => setSgstRate(parseFloat(e.target.value) || 0)} className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 text-sm text-white font-bold outline-none" />
                  </div>
                </div>
              )}

              {taxType === "IGST" && (
                <div>
                  <label className={labelClasses}>IGST (%)</label>
                  <input type="number" step="0.1" value={igstRate} onChange={(e) => setIgstRate(parseFloat(e.target.value) || 0)} className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 text-sm text-white font-bold outline-none" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. ADDITIONAL PARAMETERS */}
        {taxType!=="NONE" && <GstFields initial={invoice.gstDetails} gstin={invoice.client?.gstId} items={gstItems} reverse={reverse} setReverse={setReverse} origin={origin} change={setTaxType}/>}

        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            4. Additional Parameters
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-1">
              <HeroDatePicker
                label="Due Date (Optional)"
                value={dueDate}
                onChange={(val) => setDueDate(val)}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClasses}>Invoice Notes / Terms</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputClasses}
                placeholder="Payment terms, bank details, or thank you note..."
              />
            </div>
          </div>
        </div>

        {/* TOTALS SUMMARY */}
        <div className="bg-gradient-to-br from-black/80 to-[#131313] p-8 rounded-[2rem] border border-white/10 shadow-2xl">
          <div className="space-y-4 font-mono text-sm">
            <div className="flex justify-between text-white/60">
              <span>Subtotal ({selectedTaskIds.length + customLineItems.length} items)</span>
              <span>{formatCurrency(subtotal, currency)}</span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400 font-bold">
                <span>Discount</span>
                <span>-{formatCurrency(discountAmount, currency)}</span>
              </div>
            )}

            {taxType === "CGST_SGST" && (
              <>
                <div className="flex justify-between text-white/60">
                  <span>CGST ({cgstRate}%)</span>
                  <span>{formatCurrency(cgstAmount, currency)}</span>
                </div>
                <div className="flex justify-between text-white/60">
                  <span>SGST ({sgstRate}%)</span>
                  <span>{formatCurrency(sgstAmount, currency)}</span>
                </div>
              </>
            )}

            {taxType === "IGST" && (
              <div className="flex justify-between text-white/60">
                <span>IGST ({igstRate}%)</span>
                <span>{formatCurrency(igstAmount, currency)}</span>
              </div>
            )}

            <div className="h-px bg-white/10 w-full my-4" />

            <div className="flex justify-between text-2xl font-bold text-white">
              <span className="font-sans uppercase tracking-widest text-lg pt-1">
                Total Amount ({currency})
              </span>
              <span className="text-emerald-400">{formatCurrency(totalAmount, currency)}</span>
            </div>

            {invoice.amountPaid > 0 && (
              <div className="flex justify-between text-white/60 pt-2 border-t border-white/5">
                <span>Amount Already Paid</span>
                <span className="text-emerald-400">-{formatCurrency(invoice.amountPaid, currency)}</span>
              </div>
            )}

            <div className="flex justify-between text-xl font-bold text-red-500 pt-2">
              <span className="font-sans uppercase tracking-widest text-sm pt-1">
                Balance Due
              </span>
              <span>{formatCurrency(balanceDue, currency)}</span>
            </div>
          </div>

          <div className="flex gap-4 mt-8">
            <button
              type="button"
              onClick={() => router.push(`/dashboard/billing/${invoice.id}`)}
              className="flex-1 py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-xs transition-all text-white/60 bg-white/5 hover:bg-white/10 hover:text-white border border-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-xs transition-all duration-300 text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Saving Changes..." : "Save Invoice Changes"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
