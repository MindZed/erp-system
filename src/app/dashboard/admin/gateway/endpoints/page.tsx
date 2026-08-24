import { getModalEndpoints, createModalEndpoint, deleteModalEndpoint, getGpuPricing } from "@/actions/gateway.actions";
import { revalidatePath } from "next/cache";
import DeleteFormClient from "../components/DeleteFormClient";
import { BasilAdd } from "@/app/components/Svgs/svgs";

export default async function EndpointsPage() {
  const [endpoints, pricingTiers] = await Promise.all([
    getModalEndpoints(),
    getGpuPricing()
  ]);

  async function handleCreate(formData: FormData) {
    "use server";
    await createModalEndpoint({
      name: formData.get("name") as string,
      baseUrl: formData.get("baseUrl") as string,
      masterKey: formData.get("masterKey") as string,
      gpuPricingId: formData.get("gpuPricingId") as string || null, 
      priority: parseInt(formData.get("priority") as string) || 1,
    });
    revalidatePath("/dashboard/admin/gateway/endpoints");
  }

  async function handleDeleteEndpoint(formData: FormData) {
    "use server";
    const id = formData.get("id") as string;
    await deleteModalEndpoint(id);
    revalidatePath("/dashboard/admin/gateway/endpoints");
  }

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter">
            Manage <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-500 drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]">Endpoints</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Configure Root AI Providers
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Section */}
        <div className="lg:col-span-1">
          <div className="bg-[#131313]/80 backdrop-blur-xl p-8 rounded-[2rem] border border-white/5 shadow-2xl hover:border-white/10 transition-colors">
            <h2 className="text-xl font-black uppercase tracking-widest mb-6 flex items-center gap-3">
              <BasilAdd className="h-6 text-emerald-500" /> New Endpoint
            </h2>
            <form action={handleCreate} className="flex flex-col gap-5">
              <div>
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Endpoint Name</label>
                <input name="name" placeholder="e.g. Primary Cluster" required className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Base URL</label>
                <input name="baseUrl" placeholder="https://...modal.run/v1" required className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Master Key</label>
                <input name="masterKey" placeholder="sk-..." required type="password" className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">GPU Pricing Tier</label>
                <select name="gpuPricingId" required className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white [&>option]:bg-black">
                  <option value="" disabled selected>Select a Pricing Tier</option>
                  {pricingTiers.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (${p.costPer1kTokens.toFixed(6)}/1k)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-2 block">Routing Priority</label>
                <input name="priority" type="number" defaultValue={1} placeholder="1 = Highest" className="w-full bg-black/50 border border-white/10 p-4 rounded-xl text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all text-white placeholder:text-white/20" />
              </div>
              <button type="submit" className="mt-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black uppercase tracking-[0.2em] py-4 rounded-xl hover:from-emerald-500 hover:to-teal-500 transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_30px_rgba(16,185,129,0.4)] hover:-translate-y-1">
                Deploy Endpoint
              </button>
            </form>
          </div>
        </div>

        {/* Table Section */}
        <div className="lg:col-span-2">
          <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden hover:border-white/10 transition-colors">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-white/5 text-left">
                <thead className="bg-black/40 text-white/40 uppercase text-[10px] font-black tracking-[0.2em]">
                  <tr>
                    <th className="px-8 py-6">Identity</th>
                    <th className="px-8 py-6">Connection Target</th>
                    <th className="px-8 py-6 text-center">Priority</th>
                    <th className="px-8 py-6 text-center">Status</th>
                    <th className="px-8 py-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {endpoints.map((e) => (
                    <tr key={e.id} className="hover:bg-white/5 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="font-bold text-sm text-white group-hover:text-emerald-400 transition-colors">{e.name}</div>
                        <div className="text-[10px] text-white/30 uppercase tracking-widest mt-1">ID: {e.id.slice(-8)}</div>
                      </td>
                      <td className="px-8 py-6 font-mono text-xs text-white/50 group-hover:text-white/80 transition-colors truncate max-w-[200px]">
                        {e.baseUrl}
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-white/70">
                          {e.priority}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${e.status === 'ACTIVE' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-red-400 border-red-500/30 bg-red-500/10'}`}>
                          {e.status}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <DeleteFormClient 
                          id={e.id} 
                          action={handleDeleteEndpoint} 
                          confirmMessage={`Are you sure you want to delete the endpoint "${e.name}"? This might disrupt AI traffic if it's the only active endpoint.`} 
                        />
                      </td>
                    </tr>
                  ))}
                  {endpoints.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-8 py-12 text-center text-xs text-white/40 uppercase tracking-widest font-bold">
                        No endpoints configured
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
