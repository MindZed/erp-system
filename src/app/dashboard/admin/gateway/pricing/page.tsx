import { getModelPricing, deleteModelPricing, getModalEndpoints } from "@/actions/gateway.actions";
import PricingFormClient from "./components/PricingFormClient";
import DeleteFormClient from "../components/DeleteFormClient";

export default async function PricingPage() {
  const [pricingTiers, endpoints] = await Promise.all([
    getModelPricing(),
    getModalEndpoints()
  ]);

  // Auto-discover models from all active endpoints
  const discoveredModels = new Set<string>();
  
  await Promise.all(endpoints.filter(e => e.status === "ACTIVE").map(async (endpoint) => {
    try {
      const url = `${endpoint.baseUrl.replace(/\/$/, "")}/models`;
      const res = await fetch(url, {
        headers: { "Authorization": `Bearer ${endpoint.masterKey}` },
        next: { revalidate: 60 } // Cache for 60 seconds to avoid spamming
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.data && Array.isArray(data.data)) {
          data.data.forEach((model: any) => {
            if (model.id) discoveredModels.add(model.id);
          });
        }
      }
    } catch (e) {
      console.error(`Failed to fetch models from ${endpoint.name}:`, e);
    }
  }));

  // Create a combined list: all discovered models + any models that have explicit pricing
  const allModelNames = new Set([...discoveredModels, ...pricingTiers.map(p => p.name)]);
  
  // Sort alphabetically
  const sortedModels = Array.from(allModelNames).sort();

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter">
            Model <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Pricing</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Auto-Discovered Infrastructure Costs
          </p>
        </div>
      </div>

      <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden hover:border-white/10 transition-colors">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/5 text-left">
            <thead className="bg-black/40 text-white/40 uppercase text-[10px] font-black tracking-[0.2em]">
              <tr>
                <th className="px-8 py-6">Model Name</th>
                <th className="px-8 py-6 text-center">Status</th>
                <th className="px-8 py-6 text-center">Pricing Config</th>
                <th className="px-8 py-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sortedModels.map((modelName) => {
                const pricingRecord = pricingTiers.find(p => p.name === modelName);
                const isDiscovered = discoveredModels.has(modelName);

                return (
                  <tr key={modelName} className="hover:bg-white/5 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="font-bold text-sm text-white group-hover:text-red-400 transition-colors">{modelName}</div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      {isDiscovered ? (
                        <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
                          Online
                        </span>
                      ) : (
                        <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border text-amber-400 border-amber-500/30 bg-amber-500/10">
                          Offline
                        </span>
                      )}
                    </td>
                    <td className="px-8 py-4">
                      <PricingFormClient modelName={modelName} currentPriceTokens={pricingRecord?.costPer1kTokens} currentPriceRequests={pricingRecord?.costPer1kRequests} />
                    </td>
                    <td className="px-8 py-6 text-center">
                      {pricingRecord && (
                        <DeleteFormClient 
                          id={pricingRecord.id} 
                          action={async (formData: FormData) => {
                            "use server";
                            await deleteModelPricing(formData.get("id") as string);
                          }} 
                          confirmMessage={`Are you sure you want to remove pricing for ${modelName}? Usage will be billed at $0.00.`} 
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
              {sortedModels.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-8 py-12 text-center text-xs text-white/40 uppercase tracking-widest font-bold">
                    No models discovered. Ensure your endpoints are ACTIVE.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
