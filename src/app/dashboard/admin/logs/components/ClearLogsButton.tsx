// src/app/dashboard/admin/logs/components/ClearLogsButton.tsx
"use client";

import { useState } from "react";
import { clearAllAuditLogs } from "@/actions/admin/audit.actions";

interface ClearLogsButtonProps {
  logType?: "AUDIT" | "SECURITY" | "ALL";
}

export default function ClearLogsButton({ logType = "AUDIT" }: ClearLogsButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);

  const handleClear = async () => {
    if (confirmText !== "DELETE") return;
    setLoading(true);
    await clearAllAuditLogs(logType);
    setIsOpen(false);
    setConfirmText("");
    setLoading(false);
  };

  const labelText = logType === "SECURITY" ? "Security Logs" : logType === "ALL" ? "All Logs" : "Audit Logs";

  return (
    <>
      {/* ⚠️ Low-prominence trigger (not button-like) */}
      <button
        onClick={() => setIsOpen(true)}
        className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500/60 hover:text-red-400 border-b border-dashed border-red-500/30 hover:border-red-400 transition-colors drop-shadow-[0_0_10px_rgba(239,68,68,0.3)] mt-2"
      >
        Clear {labelText}
      </button>

      {/* 🔥 Danger Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#131313]/95 border border-red-900/60 p-10 rounded-[2rem] max-w-md w-full shadow-[0_0_50px_rgba(239,68,68,0.15)] relative overflow-hidden">

            {/* Title */}
            <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-red-800 uppercase tracking-tight mb-4 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
              Clear {labelText} History
            </h2>

            {/* Warning text */}
            <p className="text-white/60 text-sm leading-relaxed tracking-wide">
              This action is{" "}
              <span className="text-red-500 font-bold drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]">PERMANENT</span>.
              <br />
              All {labelText.toLowerCase()} records will be deleted and{" "}
              <span className="text-red-400 font-semibold italic">
                cannot be recovered
              </span>.
            </p>

            {/* Confirmation input */}
            <div className="mt-8">
              <label className="text-[10px] uppercase font-black tracking-[0.2em] text-white/40 mb-3 block">
                Type{" "}
                <span className="text-white bg-white/10 px-2 py-0.5 rounded font-mono mx-1 shadow-inner">
                  DELETE
                </span>{" "}
                to confirm
              </label>

              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-white text-sm outline-none focus:border-red-500 focus:bg-white/5 transition-all placeholder:text-white/20 shadow-inner"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-4 mt-8">
              {/* Cancel — visually stronger */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  setConfirmText("");
                }}
                className="flex-1 px-6 py-4 rounded-2xl bg-white/10 text-white/70 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white/20 hover:text-white transition-all"
              >
                Cancel
              </button>

              {/* Destructive */}
              <button
                disabled={confirmText !== "DELETE" || loading}
                onClick={handleClear}
                className={`flex-1 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300
                            ${
                              confirmText === "DELETE" && !loading
                                ? "bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:-translate-y-0.5"
                                : "bg-red-900/20 border border-red-900/30 text-red-900/50 cursor-not-allowed"
                            }`}
              >
                {loading ? "Clearing..." : "Yes, Clear Logs"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}