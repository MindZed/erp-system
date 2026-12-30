"use client";

import React, { useState } from "react";
import Link from "next/link";
import AgencySettingsModal from "./AgencySettingsModal";

interface BillingHeaderActionsProps {
  initialSettings: any;
}

export default function BillingHeaderActions({ initialSettings }: BillingHeaderActionsProps) {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      <div className="flex items-center flex-wrap gap-2 self-start md:self-auto shrink-0">
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="h-9 px-3.5 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
        >
          <span className="material-symbols-outlined text-[16px] text-text-muted">tune</span>
          <span>Agency &amp; FX Settings</span>
        </button>

        <Link href="/dashboard/billing/sla" className="px-3 py-2 text-xs text-text-primary border border-border-subtle rounded-lg">Hosting SLAs</Link>
        <Link href="/dashboard/billing/expenses"
          className="h-9 px-3.5 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
        >
          <span className="material-symbols-outlined text-[16px] text-text-muted">account_balance_wallet</span>
          <span>Expense Ledger</span>
        </Link>

        <Link
          href="/dashboard/billing/new"
          className="h-9 px-4 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm shadow-action-red/20"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          <span>New Invoice</span>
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
