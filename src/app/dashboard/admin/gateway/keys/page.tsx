import { getClientApiKeys, deleteClientApiKey } from "@/actions/gateway.actions";
import KeyFormClient from "./components/KeyFormClient";
import DeleteFormClient from "../components/DeleteFormClient";
import { revalidatePath } from "next/cache";

export default async function KeysPage() {
  const keys = await getClientApiKeys();

  async function handleDeleteKey(formData: FormData) {
    "use server";
    const id = formData.get("id") as string;
    await deleteClientApiKey(id);
    revalidatePath("/dashboard/admin/gateway/keys");
  }

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter">
            API <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Keys</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Identity & Authorization Control
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Section */}
        <div className="lg:col-span-1">
          <KeyFormClient />
        </div>

        {/* Table Section */}
        <div className="lg:col-span-2">
          <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden hover:border-white/10 transition-colors">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-white/5 text-left">
                <thead className="bg-black/40 text-white/40 uppercase text-[10px] font-black tracking-[0.2em]">
                  <tr>
                    <th className="px-8 py-6">Name / Owner</th>
                    <th className="px-8 py-6">Secure Key</th>
                    <th className="px-8 py-6 text-center">Policy</th>
                    <th className="px-8 py-6 text-center">Usage</th>
                    <th className="px-8 py-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {keys.map((k) => (
                    <tr key={k.id} className="hover:bg-white/5 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="font-bold text-sm text-white group-hover:text-red-400 transition-colors">{k.name}</div>
                        <div className="text-[9px] text-white/40 uppercase tracking-widest mt-1 font-black">
                          {k.ownerType} {k.client ? `• ${k.client.companyName}` : ''}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="font-mono text-xs text-white/60 bg-black/50 border border-white/10 px-3 py-1.5 rounded-lg inline-block group-hover:text-white transition-colors">
                          {k.keyPrefix}••••••••••••
                        </div>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className="text-xs font-bold text-white/80">{k.rateLimitRpm} <span className="text-[9px] text-white/40 uppercase tracking-widest">RPM</span></div>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className="text-xs font-bold text-emerald-400">{Number(k.totalTokensUsed).toLocaleString()}</div>
                        <div className="text-[9px] text-white/40 uppercase tracking-widest mt-1 font-black">Tokens</div>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <DeleteFormClient 
                          id={k.id} 
                          action={handleDeleteKey} 
                          confirmMessage={`Are you sure you want to permanently delete the API key for ${k.name}? This will instantly revoke access.`} 
                        />
                      </td>
                    </tr>
                  ))}
                  {keys.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-8 py-12 text-center text-xs text-white/40 uppercase tracking-widest font-bold">
                        No active keys found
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
