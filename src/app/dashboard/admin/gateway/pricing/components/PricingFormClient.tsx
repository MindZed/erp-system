"use client";

import { createGpuPricing } from "@/actions/gateway.actions";
import { BasilAdd } from "@/app/components/Svgs/svgs";

export default function PricingFormClient() {
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const cost = parseFloat(formData.get("costPer1kTokens") as string);
    
    try {
      await createGpuPricing({ name, costPer1kTokens: cost });
      // Reset form
      (e.target as HTMLFormElement).reset();
      // Optional: A real app might want to trigger a router.refresh() here, but server actions with revalidatePath usually handle it. 
      // Wait, createGpuPricing doesn't have revalidatePath inside it right now. We should handle it there, but for now we can just force reload or let revalidatePath handle it.
      // We will add revalidatePath to the Server Action in a moment.
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl p-8 rounded-[2rem] border border-white/5 shadow-2xl hover:border-white/10 transition-colors">
      <h2 className="text-xl font-black uppercase tracking-widest mb-6 flex items-center gap-3">
        <BasilAdd className="h-6 text-amber-500" /> New Pricing Tier
      </h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Hardware Tier Name</label>
          <input name="name" placeholder="e.g. L4 GPU (Base)" required className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 transition-all text-white placeholder:text-white/20" />
        </div>
        <div>
          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Cost per 1,000 Tokens ($)</label>
          <input name="costPer1kTokens" type="number" step="0.000001" defaultValue="0.00015" placeholder="0.00015" required className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 transition-all text-white placeholder:text-white/20" />
        </div>
        <button type="submit" className="mt-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white font-black uppercase tracking-[0.2em] py-4 rounded-xl hover:from-amber-500 hover:to-orange-500 transition-all shadow-[0_0_20px_rgba(245,158,11,0.2)] hover:shadow-[0_0_30px_rgba(245,158,11,0.4)] hover:-translate-y-1">
          Create Tier
        </button>
      </form>
    </div>
  );
}
