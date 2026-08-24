"use client";

import { upsertModelPricing } from "@/actions/gateway.actions";
import { useState } from "react";

export default function PricingFormClient({ modelName, currentPriceTokens, currentPriceRequests }: { modelName: string, currentPriceTokens?: number, currentPriceRequests?: number }) {
  const [loading, setLoading] = useState(false);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const costTokens = parseFloat(formData.get("costTokens") as string) || 0;
    const costRequests = parseFloat(formData.get("costRequests") as string) || 0;
    try {
      await upsertModelPricing(modelName, costTokens, costRequests);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSave} className="flex gap-4 items-center justify-center">
      <div className="flex gap-2 items-center" title="Cost / 1k Tokens">
        <span className="text-white/40 text-xs font-mono">$</span>
        <input 
          name="costTokens" 
          type="number" 
          step="0.000001" 
          defaultValue={currentPriceTokens !== undefined ? currentPriceTokens : undefined}
          placeholder="Tokens (0.0001)"
          className="bg-black/50 border border-white/10 px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white placeholder:text-white/20 w-32 text-right font-mono"
        />
      </div>
      <div className="flex gap-2 items-center" title="Cost / 1k Requests">
        <span className="text-white/40 text-xs font-mono">$</span>
        <input 
          name="costRequests" 
          type="number" 
          step="0.000001" 
          defaultValue={currentPriceRequests !== undefined ? currentPriceRequests : undefined}
          placeholder="Reqs (1.50)"
          className="bg-black/50 border border-white/10 px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white placeholder:text-white/20 w-32 text-right font-mono"
        />
      </div>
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
