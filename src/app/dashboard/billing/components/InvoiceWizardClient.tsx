"use client";

import {dayAfter} from "@/lib/billing/status";
import { useState, useEffect } from "react";
import GstFields, {readGST} from "./GstFields";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { getUnbilledTasks, createInvoice } from "@/actions/billing/invoice.actions";
import { BasilAdd, MdiDeleteOutline } from "@/app/components/Svgs/svgs";
import HeroSelect from "@/app/components/ui/HeroSelect";
import HeroDatePicker from "@/app/components/ui/HeroDatePicker";
import { CURRENCY_OPTIONS, formatCurrency, getCurrencySymbol } from "@/lib/currency";

interface InvoiceWizardClientProps {
  origin:string;
  projects: any[];
}

interface CustomLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export default function InvoiceWizardClient({ origin, projects }: InvoiceWizardClientProps) {
  const router = useRouter();

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [tasks, setTasks] = useState<any[]>([]);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);

  const [currency, setCurrency] = useState<string>("INR");
  const [customLineItems, setCustomLineItems] = useState<CustomLineItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  const [taxType, setTaxType] = useState<"NONE" | "CGST_SGST" | "IGST">("NONE");
  const [cgstRate, setCgstRate] = useState(9);
  const [sgstRate, setSgstRate] = useState(9);
  const [igstRate, setIgstRate] = useState(18);
  const [dueDate, setDueDate] = useState(()=>dayAfter(15));
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedProjectId) {
      setTasks([]);
      setSelectedTaskIds([]);
      setCustomLineItems([]);
      return;
    }

    setReverse(false);
    setDiscountAmount(0);
    setCustomLineItems([]);
    setSelectedTaskIds([]);
    setTasks([]);
    let active = true;
    const proj = projects.find((p) => p.id === selectedProjectId);
    const defaultCurr = proj?.currency || proj?.client?.preferredCurrency || "INR";
    setCurrency(defaultCurr);
    if (defaultCurr !== "INR") {
      setTaxType("NONE");
    }

    const fetchTasks = async () => {
      setIsLoadingTasks(true);
      try {
        const unbilledTasks = await getUnbilledTasks(selectedProjectId);
        if (!active) return;
        setTasks(unbilledTasks);
        setSelectedTaskIds([]);
      } catch {
        toast.error("Failed to fetch unbilled tasks.");
      } finally {
        if (active) setIsLoadingTasks(false);
      }
    };

    fetchTasks();
    return () => { active = false; };
  }, [selectedProjectId, projects]);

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

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const symbol = getCurrencySymbol(currency);

  const [reverse,setReverse]=useState<boolean>(false);
  const gstItems=Array.from(new Set([
    ...tasks.filter(t=>selectedTaskIds.includes(t.id)).map(t=>String(t.name).trim()),
    ...customLineItems.map(t=>t.description.trim())
  ].filter(Boolean)));
  const tasksSubtotal = tasks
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject?.client?.id) {
      toast.error("Selected project has no associated client.");
      return;
    }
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
      const res = await createInvoice({
        gstDetails: taxType==="NONE"?undefined:readGST(e.currentTarget as HTMLFormElement,gstItems,reverse),
        billingAddress: String(new FormData(e.currentTarget as HTMLFormElement).get("billingAddress") ?? ""),
        projectId: selectedProjectId,
        clientId: selectedProject.client.id,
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
        router.push(`/dashboard/billing/${res.invoiceId}`);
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
    <form onSubmit={handleSubmit} className="w-full max-w-4xl bg-[#131313]/80 backdrop-blur-xl p-6 md:p-10 rounded-[2rem] border border-white/5 shadow-2xl space-y-10">
      {/* 1. PROJECT & CURRENCY SELECTION */}
      <div>
        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
          1. Select Project, Client &amp; Currency
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <HeroSelect
              label="Project Context"
              isRequired
              placeholder="-- SELECT PROJECT --"
              value={selectedProjectId}
              onChange={(val: any) => setSelectedProjectId(typeof val === "string" ? val : val?.target?.value)}
              options={projects.map((p) => ({
                value: p.id,
                label: `${p.name} ${p.client ? `(Client: ${p.client.name})` : "(No Client Attached)"}`,
                disabled: !p.client,
              }))}
            />
          </div>
          <div>
            <HeroSelect
              label="Invoice Currency"
              isRequired
              value={currency}
              onChange={(val: any) => setCurrency(typeof val === "string" ? val : val?.target?.value)}
              options={CURRENCY_OPTIONS}
            />
          </div>
        </div>
      </div>

      {/* 2. LINE ITEMS SELECTION */}
      {selectedProject && (<label className="block text-sm text-white/80">Client billing address
        <textarea key={selectedProjectId} name="billingAddress" required={taxType!=="NONE"} maxLength={400} defaultValue={selectedProject?.client?.address ?? ""} rows={3}
          placeholder="Street, city, state, PIN and country" className="mt-2 block w-full rounded-xl border border-white/15 bg-black/30 p-3 text-white"/>
        <span className="text-xs text-zinc-400">Printed on this invoice. Defaults to the client profile address.</span>
      </label>)}
      {selectedProject?.budgetAmount > 0 && !selectedProject.invoices.length && (
        <section className="rounded-xl border border-sky-400/30 bg-sky-400/5 p-4 space-y-2">
          <h3 className="font-semibold">Full project invoice · before tax</h3>
          <p className="text-sm">Original {formatCurrency(selectedProject.budgetAmount + selectedProject.quoteDiscount, selectedProject.currency)}
            {" − "}discount {formatCurrency(selectedProject.quoteDiscount, selectedProject.currency)}
            {" = "}{formatCurrency(selectedProject.budgetAmount, selectedProject.currency)}</p>
          <button type="button" className="rounded-lg bg-sky-800 text-white text-sm py-2 px-3" onClick={()=>{
            if ((selectedTaskIds.length || customLineItems.length || discountAmount) && !confirm("Replace selected tasks, items and discount with the full project quote?")) return;
            setSelectedTaskIds([]);
            setCurrency(selectedProject.currency);
            setCustomLineItems([{id:crypto.randomUUID(),description:selectedProject.name,quantity:1,unitPrice:Number((selectedProject.budgetAmount+selectedProject.quoteDiscount).toFixed(2))}]);
            setDiscountAmount(selectedProject.quoteDiscount);
          }}>Use full project quote</button>
          <p className="text-xs text-zinc-400">Adds one project item. Leave covered tasks unchecked to avoid billing twice. Review GST below.</p>
        </section>
      )}
      {selectedProjectId && (
        <div className="space-y-8">
          <div>
            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
              2. Billable Project Tasks
            </h3>

            {isLoadingTasks ? (
              <div className="text-white/40 text-sm font-mono animate-pulse">Scanning task registry...</div>
            ) : tasks.length === 0 ? (
              <div className="p-6 bg-black/40 border border-white/10 rounded-2xl text-center text-[10px] text-white/40 uppercase font-black tracking-widest">
                No unbilled tasks with a price found for this project.
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => handleTaskToggle(task.id)}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer select-none ${
                      selectedTaskIds.includes(task.id)
                        ? "bg-red-500/10 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]"
                        : "bg-black/40 border-white/5 hover:border-white/20 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-5 h-5 rounded flex items-center justify-center border transition-all ${
                          selectedTaskIds.includes(task.id) ? "bg-red-500 border-red-400 text-white" : "bg-transparent border-white/20"
                        }`}
                      >
                        {selectedTaskIds.includes(task.id) && (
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
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-2">
              <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
                Ad-Hoc Line Items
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
                No custom items added. Use the button above to add retainers, hosting, domains, etc.
              </p>
            ) : (
              <div className="space-y-4">
                {customLineItems.map((item) => (
                  <div key={item.id} className="grid grid-cols-12 gap-4 items-center bg-black/40 p-4 rounded-xl border border-white/5">
                    <div className="col-span-12 md:col-span-5">
                      <label className="block text-[9px] text-white/40 uppercase tracking-widest mb-1">Description</label>
                      <input
                        required
                        value={item.description}
                        onChange={(e) => updateCustomLineItem(item.id, "description", e.target.value)}
                        className="w-full bg-transparent border-b border-white/10 py-2 text-sm text-white focus:border-red-500 outline-none transition-all"
                        placeholder="e.g. Monthly Cloud Hosting / Domain Renewal"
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
                      <button type="button" onClick={() => removeCustomLineItem(item.id)} className="text-white/20 hover:text-red-500 transition-colors pt-4">
                        <MdiDeleteOutline className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. TAX & DETAILS */}
      {(selectedTaskIds.length > 0 || customLineItems.length > 0) && (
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

        {taxType!=="NONE" && <GstFields key={selectedProjectId} gstin={selectedProject?.client?.gstId} items={gstItems} reverse={reverse} setReverse={setReverse} origin={origin} change={setTaxType}/>}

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
                <div className="flex gap-3 mt-2 text-sm">{[0,7,15].map(n=><button key={n} type="button" onClick={()=>setDueDate(dayAfter(n))}>{n?n+" days":"Today"}</button>)}</div>
              </div>
              <div className="md:col-span-2">
                <label className={labelClasses}>Invoice Notes / Terms</label>
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClasses} placeholder="Payment terms, bank details, or thank you note..." />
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
                <span className="font-sans uppercase tracking-widest text-lg pt-1">Total Amount ({currency})</span>
                <span className="text-emerald-400">{formatCurrency(totalAmount, currency)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-8 w-full py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-xs transition-all duration-300 text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Generating Dispatch..." : "Generate Invoice"}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
