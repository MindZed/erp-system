import { getGpuPricing, deleteGpuPricing } from "@/actions/gateway.actions";
import PricingFormClient from "./components/PricingFormClient";
import DeleteFormClient from "../components/DeleteFormClient";

export default async function PricingPage() {
  const pricingTiers = await getGpuPricing();

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter">
            GPU <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-600 drop-shadow-[0_0_15px_rgba(245,158,11,0.3)]">Pricing</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Manage Infrastructure Costs
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Section */}
        <div className="lg:col-span-1">
          <PricingFormClient />
        </div>

        {/* Table Section */}
        <div className="lg:col-span-2">
          <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden hover:border-white/10 transition-colors">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-white/5 text-left">
                <thead className="bg-black/40 text-white/40 uppercase text-[10px] font-black tracking-[0.2em]">
                  <tr>
                    <th className="px-8 py-6">Hardware Tier</th>
                    <th className="px-8 py-6">Cost / 1k Tokens</th>
                    <th className="px-8 py-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {pricingTiers.map((p) => (
                    <tr key={p.id} className="hover:bg-white/5 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="font-bold text-sm text-white group-hover:text-amber-400 transition-colors">{p.name}</div>
                      </td>
                      <td className="px-8 py-6 font-mono text-xs text-white/70">
                        ${p.costPer1kTokens.toFixed(6)}
                      </td>
                      <td className="px-8 py-6 text-center">
                        <DeleteFormClient 
                          id={p.id} 
                          action={async (formData: FormData) => {
                            "use server";
                            await deleteGpuPricing(formData.get("id") as string);
                          }} 
                          confirmMessage={`Are you sure you want to delete the ${p.name} pricing tier? Endpoints using this tier might be affected.`} 
                        />
                      </td>
                    </tr>
                  ))}
                  {pricingTiers.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-8 py-12 text-center text-xs text-white/40 uppercase tracking-widest font-bold">
                        No pricing tiers configured
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
