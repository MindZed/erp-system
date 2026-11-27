"use client";

import { useState } from "react";
import Link from "next/link";
import { BasilAdd } from "@/app/components/Svgs/svgs";
import AgencySettingsModal from "./AgencySettingsModal";

interface BillingHeaderActionsProps {
  initialSettings: any;
}

export default function BillingHeaderActions({ initialSettings }: BillingHeaderActionsProps) {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/dashboard/billing/expenses"
          className="bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 hover:text-white py-3.5 px-5 rounded-xl transition-all flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest"
        >
          Expense Ledger
        </Link>

        <button
          onClick={() => setShowSettings(true)}
          className="bg-white/5 border border-white/10 text-white/60 hover:text-white py-3.5 px-5 rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest"
        >
          <span>⚙</span> Config
        </button>

        <Link
          href="/dashboard/billing/new"
          className="bg-gradient-to-r from-red-600 to-rose-600 text-xs text-white py-3.5 px-6 rounded-xl hover:from-red-500 hover:to-rose-500 transition-all flex items-center justify-center gap-2 font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1"
        >
          <BasilAdd className="h-5 w-5" /> Create Invoice
        </Link>
      </div>

      {showSettings && (
        <AgencySettingsModal 
          initialSettings={initialSettings} 
          onClose={() => setShowSettings(false)} 
        />
      )}
    </>
  );
}
