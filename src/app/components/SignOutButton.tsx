// src/app/components/SignOutButton.tsx

"use client";

import { signOut } from "next-auth/react";
import { MaterialSymbolsLogoutRounded } from "./Svgs/svgs";

export default function SignOutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/" })} 
      className="w-full flex items-center gap-3 px-4 py-3 text-[11px] font-black uppercase tracking-[0.2em] text-primaryRed hover:bg-primaryRed hover:text-white transition-all rounded-xl group"
    >
      {/* Icon uses the group-hover logic to turn white when the button background turns red */}
      <MaterialSymbolsLogoutRounded className="h-4 w-4 transition-colors" />
      
      <span className="italic">Terminate Session</span>
    </button>
  );
}