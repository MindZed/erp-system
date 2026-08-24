"use client";

import { useState } from "react";
import { createClientApiKey } from "@/actions/gateway.actions";
import { ApiKeyOwnerType } from "@prisma/client";
import { BasilAdd } from "@/app/components/Svgs/svgs";

export default function KeyFormClient() {
  const [newKey, setNewKey] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const type = formData.get("ownerType") as ApiKeyOwnerType;
    const rateLimit = parseInt(formData.get("rateLimit") as string, 10);
    
    try {
      const created = await createClientApiKey({
        name,
        ownerType: type,
        ownerName: type !== ApiKeyOwnerType.CLIENT ? name : undefined,
        rateLimitRpm: rateLimit,
      });
      // The action returns { rawKey: '...' }
      setNewKey(created.rawKey);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl p-8 rounded-[2rem] border border-white/5 shadow-2xl hover:border-white/10 transition-colors">
      <h2 className="text-xl font-black uppercase tracking-widest mb-6 flex items-center gap-3">
        <BasilAdd className="h-6 text-red-500" /> Generate Key
      </h2>

      {newKey ? (
        <div className="bg-red-500/10 border border-red-500/30 p-6 rounded-xl text-center">
          <p className="text-sm font-bold text-red-400 mb-2">Key Generated Successfully!</p>
          <p className="text-[10px] text-white/50 uppercase tracking-widest mb-4">
            Copy this key now. It will never be shown again!
          </p>
          <div className="bg-black p-4 rounded-lg font-mono text-emerald-400 text-sm mb-4 break-all">
            {newKey}
          </div>
          <button 
            onClick={() => {
              navigator.clipboard.writeText(newKey);
              setNewKey(null);
            }} 
            className="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-3 rounded-lg transition-colors text-xs uppercase tracking-widest"
          >
            Copy & Close
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Key Identity</label>
            <input name="name" placeholder="e.g. Webhook Service" required className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white placeholder:text-white/20" />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Access Tier</label>
            <select name="ownerType" className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white appearance-none [&>option]:bg-[#1a1a1a] [&>option]:text-white">
              <option value="INTERNAL">Internal Use</option>
              <option value="CUSTOM">Custom Service</option>
              <option value="CLIENT">Client Access</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Rate Limit (RPM)</label>
            <input name="rateLimit" type="number" defaultValue={60} placeholder="60" required className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all text-white placeholder:text-white/20" />
          </div>
          <button type="submit" className="mt-4 bg-gradient-to-r from-red-600 to-rose-600 text-white font-black uppercase tracking-[0.2em] py-4 rounded-xl hover:from-red-500 hover:to-rose-500 transition-all shadow-[0_0_20px_rgba(239,68,68,0.2)] hover:shadow-[0_0_30px_rgba(239,68,68,0.4)] hover:-translate-y-1">
            Authorize Identity
          </button>
        </form>
      )}
    </div>
  );
}
