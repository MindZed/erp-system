"use client";

import { useState } from "react";
import ClientProfileForm from "@/app/components/ClientProfileForm";
import ClientBillingTab from "./ClientBillingTab";

interface ClientTabsProps {
  client: any;
}

export default function ClientTabs({ client }: ClientTabsProps) {
  const [activeTab, setActiveTab] = useState<"profile" | "billing">("profile");

  return (
    <div className="flex flex-col gap-6">
      {/* Tab Navigation */}
      <div className="flex items-center gap-4 border-b border-zGrey-2 pb-4">
        <button
          onClick={() => setActiveTab("profile")}
          className={`text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl transition-all ${
            activeTab === "profile" 
              ? "bg-primaryRed text-white shadow-[0_0_15px_rgba(239,68,68,0.4)]" 
              : "bg-zGrey-1 text-zGrey-3 border border-zGrey-2 hover:text-white"
          }`}
        >
          Profile Details
        </button>
        <button
          onClick={() => setActiveTab("billing")}
          className={`text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl transition-all ${
            activeTab === "billing" 
              ? "bg-primaryRed text-white shadow-[0_0_15px_rgba(239,68,68,0.4)]" 
              : "bg-zGrey-1 text-zGrey-3 border border-zGrey-2 hover:text-white"
          }`}
        >
          Billing History
        </button>
      </div>

      {/* Tab Content */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        {activeTab === "profile" && <ClientProfileForm client={client} />}
        {activeTab === "billing" && <ClientBillingTab invoices={client.invoices} />}
      </div>
    </div>
  );
}
