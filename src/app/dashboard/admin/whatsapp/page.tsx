// src/app/dashboard/admin/whatsapp/page.tsx

import { getWhatsAppWhitelist } from "@/actions/whatsapp.actions";
import WhatsAppManagerClient from "./components/WhatsAppManagerClient";
import WhitelistClient from "./components/WhitelistClient";

export const metadata = {
  title: "WhatsApp Manager | MindZed ERP",
  description: "Business WhatsApp pairing, session status, and outreach recipient whitelist.",
};

export default async function WhatsAppPage() {
  const whitelist = await getWhatsAppWhitelist();

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto">
      {/* Page Header */}
      <div className="border-b border-border-subtle pb-5">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle font-mono text-[10px] text-text-muted tracking-wider uppercase">
            ID: MZ-WA-COMM-01
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
          <span className="font-mono text-[11px] text-status-success">META_GATEWAY_ACTIVE</span>
        </div>
        <h1 className="font-display text-[32px] font-bold text-white tracking-tight leading-tight">
          WhatsApp Manager & Gateway Pairing
        </h1>
        <div className="w-10 h-[3px] bg-action-red rounded-full mt-2"></div>
        <p className="text-[14px] text-text-secondary mt-2 max-w-2xl">
          Live device session status, QR pairing engine, and outbound whitelist management for enterprise CRM outreach.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WhatsAppManagerClient />
        <WhitelistClient initialWhitelist={whitelist} />
      </div>
    </div>
  );
}
