// src/app/dashboard/admin/security/page.tsx

"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function SyncButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSync = () => {
    startTransition(() => {
      // router.refresh() re-runs the Server Component (SecurityTrailsPage)
      router.refresh();
    });
  };

  return (
    <button
      onClick={handleSync}
      disabled={isPending}
      className="flex items-center gap-2 px-5 py-3 bg-zGrey-2 hover:bg-zGrey-3 text-white rounded-xl transition-all text-[11px] font-black uppercase tracking-widest border border-zGrey-3 disabled:opacity-50"
    >
      <svg 
        className={`h-4 w-4 ${isPending ? 'animate-spin' : ''}`} 
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"
      >
        <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {isPending ? "Syncing..." : "Sync Logs"}
    </button>
  );
}