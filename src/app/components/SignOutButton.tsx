// src/app/components/SignOutButton.tsx

"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { handleSignOut } from "@/actions/auth/logout.action";

export default function SignOutButton() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  const onClick = async () => {
    if (loading || !session?.user?.id) return;
    
    setLoading(true);

    try {
      // 🤝 THE HANDOFF: Pass user data to the server action
      // and explicitly WAIT for it to finish the DB write.
      await handleSignOut(
        session.user.id as string, 
        (session.user as any).role
      );
    } catch (error) {
      console.error("Signout failed", error);
      // Fallback: If logging fails, force redirect so user isn't stuck
      window.location.href = "/login";
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`w-full flex items-center gap-3 px-4 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-primaryRed hover:bg-primaryRed hover:text-white transition-all rounded-xl group ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <svg 
        className={`h-4 w-4 transition-colors ${loading ? 'animate-spin' : ''}`} 
        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
      </svg>
      <span className="italic">
        {loading ? "Wiping Session..." : "Terminate Session"}
      </span>
    </button>
  );
}