import { getWhatsAppWhitelist } from "@/actions/whatsapp.actions";
import WhatsAppManagerClient from "./components/WhatsAppManagerClient";
import WhitelistClient from "./components/WhitelistClient";

export default async function WhatsAppPage() {
  const whitelist = await getWhatsAppWhitelist();

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="mb-12">
        <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter">
          WhatsApp <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]">Manager</span>
        </h1>
        <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
          Business Account Connection
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <WhatsAppManagerClient />
        <WhitelistClient initialWhitelist={whitelist} />
      </div>
    </div>
  );
}
