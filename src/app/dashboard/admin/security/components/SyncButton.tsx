// src/app/dashboard/admin/security/components/SyncButton.tsx
"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function SyncButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSync = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <button
      onClick={handleSync}
      disabled={isPending}
      className="h-9 px-3.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-white text-xs font-semibold transition-all flex items-center gap-2 shadow-sm disabled:opacity-50"
    >
      <span className={isPending ? "animate-spin" : ""}>🔄</span>
      <span>{isPending ? "Syncing..." : "Sync Real-Time Ledger"}</span>
    </button>
  );
}
