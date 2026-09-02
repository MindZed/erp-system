"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { updateInvoice } from "@/actions/billing/invoice.actions";
import { BasilAdd, MdiDeleteOutline } from "@/app/components/Svgs/svgs";
import { InvoiceStatus } from "@prisma/client";

interface EditInvoiceClientProps {
  invoice: any;
  availableTasks: any[];
}

interface CustomLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export default function EditInvoiceClient({ invoice, availableTasks }: EditInvoiceClientProps) {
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

  const [discountAmount, setDiscountAmount] = useState<number>(invoice.discountAmount || 0);
  const [gstEnabled, setGstEnabled] = useState<boolean>(invoice.gstEnabled || false);
  const [cgstRate, setCgstRate] = useState<number>(invoice.cgstRate || 9);
  const [sgstRate, setSgstRate] = useState<number>(invoice.sgstRate || 9);
  const [status, setStatus] = useState<InvoiceStatus>(invoice.status || InvoiceStatus.DRAFT);
  const [dueDate, setDueDate] = useState<string>(
    invoice.dueDate ? new Date(invoice.dueDate).toISOString().split("T")[0] : ""
  );
  const [notes, setNotes] = useState<string>(invoice.notes || "");

  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Calculate Totals
  const tasksSubtotal = availableTasks
    .filter((t) => selectedTaskIds.includes(t.id))
    .reduce((sum, t) => sum + (t.price || 0), 0);

  const customItemsSubtotal = customLineItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );

  const subtotal = tasksSubtotal + customItemsSubtotal;
  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const cgstAmount = gstEnabled ? (taxableAmount * cgstRate) / 100 : 0;
  const sgstAmount = gstEnabled ? (taxableAmount * sgstRate) / 100 : 0;
  const totalAmount = taxableAmount + cgstAmount + sgstAmount;
  const balanceDue = totalAmount - (invoice.amountPaid || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedTaskIds.length === 0 && customLineItems.length === 0) {
      toast.error("Please select at least one task or add a custom line item.");
      return;
    }

    // Validate custom items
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
        invoiceId: invoice.id,
        clientId: invoice.clientId,
        taskIds: selectedTaskIds,
        customLineItems: customLineItems.map(({ description, quantity, unitPrice }) => ({
          description,
          quantity,
          unitPrice,
        })),
        discountAmount,
        gstEnabled,
        cgstRate,
        sgstRate,
        dueDate: dueDate || undefined,
        notes,
        status,
      });

      if (res.success) {
        toast.success(res.message);
        router.push(`/dashboard/billing/${invoice.id}`);
      } else {
        toast.error(res.message);
      }
    } catch (e) {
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

        <div>
          <label className={labelClasses}>Invoice Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
            className="bg-black/60 border border-white/10 text-xs font-black uppercase tracking-widest text-white rounded-xl py-2 px-4 outline-none focus:border-red-500"
          >
            {Object.values(InvoiceStatus).map((st) => (
              <option key={st} value={st} className="bg-black text-white">
                {st}
              </option>
            ))}
          </select>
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
                          <svg
                            className="w-3 h-3"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white uppercase tracking-wider">
                          {task.name}
                        </p>
                        <p className="text-[9px] text-white/40 font-mono">
                          {task.status}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-emerald-400 font-bold">
                      ₹{task.price?.toLocaleString()}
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
                    <label className="block text-[9px] text-white/40 uppercase tracking-widest mb-1">
                      Description
                    </label>
                    <input
                      required
                      value={item.description}
                      onChange={(e) =>
                        updateCustomLineItem(item.id, "description", e.target.value)
                      }
                      className="w-full bg-transparent border-b border-white/10 py-2 text-sm text-white focus:border-red-500 outline-none transition-all"
                      placeholder="e.g. 1 Year Hosting"
                    />
                  </div>
                  <div className="col-span-6 md:col-span-3">
                    <label className="block text-[9px] text-white/40 uppercase tracking-widest mb-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      step="1"
                      required
                      value={item.quantity}
                      onChange={(e) =>
                        updateCustomLineItem(
                          item.id,
                          "quantity",
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full bg-transparent border-b border-white/10 py-2 text-sm text-white focus:border-red-500 outline-none transition-all"
                    />
                  </div>
                  <div className="col-span-5 md:col-span-3">
                    <label className="block text-[9px] text-white/40 uppercase tracking-widest mb-1">
                      Unit Price (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateCustomLineItem(
                          item.id,
                          "unitPrice",
                          parseFloat(e.target.value) || 0
                        )
                      }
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

      {/* 4. TAX & DISCOUNTS */}
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            3. Tax & Discounts
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-black/40 p-6 rounded-2xl border border-white/5 mb-6">
            <div>
              <label className={labelClasses}>Flat Discount (₹)</label>
              <input
                type="number"
                step="0.01"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                className={inputClasses}
                placeholder="0.00"
              />
              <p className="text-[9px] text-white/40 mt-2 uppercase tracking-widest">
                Applied before GST
              </p>
            </div>

            <div>
              <div className="flex items-center gap-4 mb-4 pt-1">
                <button
                  type="button"
                  onClick={() => setGstEnabled(!gstEnabled)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${
                    gstEnabled ? "bg-red-500" : "bg-white/20"
                  }`}
                >
                  <div
                    className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                      gstEnabled ? "left-7" : "left-1"
                    }`}
                  />
                </button>
                <span className="text-xs font-bold text-white uppercase tracking-widest">
                  Apply GST
                </span>
              </div>

              {gstEnabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClasses}>CGST (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={cgstRate}
                      onChange={(e) => setCgstRate(parseFloat(e.target.value) || 0)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 text-sm text-white font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className={labelClasses}>SGST (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={sgstRate}
                      onChange={(e) => setSgstRate(parseFloat(e.target.value) || 0)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 text-sm text-white font-bold outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. ADDITIONAL PARAMETERS */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            4. Additional Parameters
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-1">
              <label className={labelClasses}>Due Date (Optional)</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClasses}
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
              <span>₹{subtotal.toLocaleString()}</span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400 font-bold">
                <span>Discount</span>
                <span>-₹{discountAmount.toLocaleString()}</span>
              </div>
            )}

            {gstEnabled && (
              <>
                <div className="flex justify-between text-white/60">
                  <span>CGST ({cgstRate}%)</span>
                  <span>₹{cgstAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-white/60">
                  <span>SGST ({sgstRate}%)</span>
                  <span>₹{sgstAmount.toLocaleString()}</span>
                </div>
              </>
            )}

            <div className="h-px bg-white/10 w-full my-4" />

            <div className="flex justify-between text-2xl font-bold text-white">
              <span className="font-sans uppercase tracking-widest text-lg pt-1">
                Total Amount
              </span>
              <span className="text-emerald-400">₹{totalAmount.toLocaleString()}</span>
            </div>

            {invoice.amountPaid > 0 && (
              <div className="flex justify-between text-white/60 pt-2 border-t border-white/5">
                <span>Amount Already Paid</span>
                <span className="text-emerald-400">-₹{invoice.amountPaid.toLocaleString()}</span>
              </div>
            )}

            <div className="flex justify-between text-xl font-bold text-red-500 pt-2">
              <span className="font-sans uppercase tracking-widest text-sm pt-1">
                Balance Due
              </span>
              <span>₹{balanceDue.toLocaleString()}</span>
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
