import { getWhatsAppDemoTypes } from "@/actions/whatsapp.actions";
import { getModelPricing } from "@/actions/gateway.actions";
import DemosClient from "./components/DemosClient";

export default async function DemosPage() {
  const [demos, models] = await Promise.all([
    getWhatsAppDemoTypes(),
    getModelPricing()
  ]);

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="mb-12 flex justify-between items-end">
        <div>
          <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter">
            AI <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]">Demos</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Manage WhatsApp Chat Personas
          </p>
        </div>
      </div>

      <DemosClient initialDemos={demos} models={models} />
    </div>
  );
}
