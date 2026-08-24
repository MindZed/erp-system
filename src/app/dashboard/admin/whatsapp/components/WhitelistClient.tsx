"use client";

import { useState } from "react";
import { addToWhitelist, removeFromWhitelistAction } from "@/actions/whatsapp.actions";
import DeleteFormClient from "../../gateway/components/DeleteFormClient";

export default function WhitelistClient({ initialWhitelist }: { initialWhitelist: any[] }) {
  const [loading, setLoading] = useState(false);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const phone = formData.get("phoneNumber") as string;
    const label = formData.get("label") as string;
    
    try {
      await addToWhitelist(phone, label);
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden flex flex-col">
      <div className="p-6 md:p-8 border-b border-white/5 bg-black/40">
        <h2 className="text-xl font-black uppercase tracking-widest text-white/70 mb-2">
          AI Whitelist
        </h2>
        <p className="text-white/40 text-xs">
          Only these numbers will receive automated AI replies from the active demo. Add numbers in E.164 format (e.g., 919876543210).
        </p>
      </div>

      <div className="p-6 md:p-8 flex-1 overflow-y-auto">
        <form onSubmit={handleAdd} className="flex gap-4 mb-8">
          <input 
            type="text" 
            name="phoneNumber" 
            placeholder="Phone (e.g. 919876543210)" 
            required 
            className="flex-1 bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20"
          />
          <input 
            type="text" 
            name="label" 
            placeholder="Label (e.g. Abhinav)" 
            required 
            className="w-1/3 bg-black/50 border border-white/10 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20"
          />
          <button 
            type="submit" 
            disabled={loading}
            className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50"
          >
            Add
          </button>
        </form>

        <div className="space-y-2">
          {initialWhitelist.length === 0 ? (
            <div className="text-center py-8 text-white/30 text-xs font-black uppercase tracking-widest">
              No numbers whitelisted
            </div>
          ) : (
            initialWhitelist.map((item) => (
              <div key={item.id} className="flex justify-between items-center bg-white/5 px-4 py-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                <div>
                  <div className="font-bold text-sm text-white">{item.label}</div>
                  <div className="text-white/40 text-xs font-mono">{item.phoneNumber}</div>
                </div>
                <DeleteFormClient 
                  id={item.id} 
                  action={removeFromWhitelistAction}
                  confirmMessage={`Remove ${item.label} from whitelist?`}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
