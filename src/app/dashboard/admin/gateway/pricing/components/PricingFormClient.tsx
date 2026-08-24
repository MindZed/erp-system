"use client";

import { upsertGpuPricing } from "@/actions/gateway.actions";
import { useState } from "react";

export default function PricingFormClient({ modelName, currentPrice }: { modelName: string, currentPrice?: number }) {
  const [loading, setLoading] = useState(false);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const cost = parseFloat(formData.get("cost") as string);
    try {
      await upsertGpuPricing(modelName, cost);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSave} className="flex gap-2 items-center justify-center">
      <span className="text-white/40 text-xs font-mono">$</span>
      <input 
        name="cost" 
        type="number" 
        step="0.000001" 
        defaultValue={currentPrice !== undefined ? currentPrice : undefined}
        placeholder="0.00015"
        required 
        className="bg-black/50 border border-white/10 px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white placeholder:text-white/20 w-28 text-right font-mono"
      />
      <button 
        type="submit" 
        disabled={loading}
        className="bg-white/5 border border-white/10 text-white/70 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50"
      >
        {loading ? "..." : "Save"}
      </button>
    </form>
  );
}
