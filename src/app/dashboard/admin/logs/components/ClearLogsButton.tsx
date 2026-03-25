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
        className="text-[12px] font-black uppercase tracking-widest
                   text-red-500/40 hover:text-red-500
                   border-b border-dashed border-red-500/30
                   hover:border-red-500
                   transition-colors"
      >
        Clear {labelText}
      </button>

      {/* 🔥 Danger Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zGrey-1 border border-red-900/60 p-8 rounded-2xl max-w-md w-full shadow-2xl">

            {/* Title */}
            <h2 className="text-2xl font-extrabold text-red-500 uppercase mb-3">
              Clear {labelText} History
            </h2>

            {/* Warning text */}
            <p className="text-gray-300 text-sm leading-relaxed">
              This action is{" "}
              <span className="text-red-500 font-bold">PERMANENT</span>.
              <br />
              All {labelText.toLowerCase()} records will be deleted and{" "}
              <span className="text-red-400 font-semibold">
                cannot be recovered
              </span>.
            </p>

            {/* Confirmation input */}
            <div className="mt-6">
              <label className="text-[12px] uppercase font-bold text-gray-500 mb-2 block">
                Type{" "}
                <span className="text-white tracking-widest italic mx-1">
                  DELETE
                </span>{" "}
                to confirm
              </label>

              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full bg-zBlack border border-zGrey-2 rounded-lg
                           px-4 py-3 text-white outline-none
                           focus:border-red-500 transition"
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
                className="flex-1 px-4 py-3 rounded-xl
                           bg-gray-300 text-gray-900
                           text-sm font-bold
                           hover:bg-gray-400 transition"
              >
                Cancel
              </button>

              {/* Destructive */}
              <button
                disabled={confirmText !== "DELETE" || loading}
                onClick={handleClear}
                className={`flex-1 px-4 py-3 rounded-xl
                            text-sm font-bold transition
                            ${
                              confirmText === "DELETE" && !loading
                                ? "bg-red-700 hover:bg-red-800 text-white"
                                : "bg-red-900/30 text-red-900 cursor-not-allowed"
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