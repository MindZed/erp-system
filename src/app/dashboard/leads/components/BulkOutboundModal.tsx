"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { getDailyOutreachStats, sendBulkOutbound } from "@/actions/leads/outreach.actions";

interface BulkOutboundModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLeads: any[];
  onSuccess?: () => void;
}

export default function BulkOutboundModal({
  isOpen,
  onClose,
  selectedLeads,
  onSuccess,
}: BulkOutboundModalProps) {
  const [channel, setChannel] = useState<"WHATSAPP" | "EMAIL">("WHATSAPP");
  const [stats, setStats] = useState<any>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsLoadingStats(true);
      getDailyOutreachStats()
        .then((s) => setStats(s))
        .catch((e) => toast.error("Failed to load daily outreach quota"))
        .finally(() => setIsLoadingStats(false));
    }
  }, [isOpen]);

  const currentQuota = channel === "WHATSAPP" ? stats?.whatsapp : stats?.email;
  const remaining = currentQuota?.remaining ?? 20;
  const isOverQuota = selectedLeads.length > remaining;

  const handleDispatch = async () => {
    if (selectedLeads.length === 0) return;
    if (isOverQuota) {
      toast.error(`You have only ${remaining} ${channel} sends remaining today. Reduce selected leads.`);
      return;
    }

    setIsSending(true);
    setProgress({ current: 0, total: selectedLeads.length });

    try {
      const leadIds = selectedLeads.map((l) => l.id);
      const result = await sendBulkOutbound(leadIds, channel);

      if (result.sentCount > 0) {
        toast.success(`Successfully dispatched ${result.sentCount} ${channel} message(s)!`);
      }
      if (result.failedCount > 0) {
        toast.error(`${result.failedCount} message(s) failed. Check details.`);
      }

      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Bulk outreach failed");
    } finally {
      setIsSending(false);
      setProgress(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-[#121214] border border-white/10 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                <span>🚀</span> Bulk Outbound Dispatcher
              </h2>
              <p className="text-white/40 text-xs mt-1">
                Dispatch personalized messages to up to 20 leads per day.
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={isSending}
              className="text-white/40 hover:text-white p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {/* Channel Switcher */}
            <div>
              <label className="text-xs font-bold text-white/60 uppercase mb-2 block">
                Select Outbound Channel
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setChannel("WHATSAPP")}
                  className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                    channel === "WHATSAPP"
                      ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400 shadow-lg shadow-emerald-500/10"
                      : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                  }`}
                >
                  <span className="text-2xl">💬</span>
                  <div className="text-left">
                    <p className="font-bold text-sm text-white">WhatsApp</p>
                    <p className="text-[11px] text-white/40 font-mono">
                      {isLoadingStats ? "..." : `${stats?.whatsapp?.remaining ?? 20}/20 left today`}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setChannel("EMAIL")}
                  className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                    channel === "EMAIL"
                      ? "bg-blue-500/10 border-blue-500/50 text-blue-400 shadow-lg shadow-blue-500/10"
                      : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                  }`}
                >
                  <span className="text-2xl">✉️</span>
                  <div className="text-left">
                    <p className="font-bold text-sm text-white">Email (Resend)</p>
                    <p className="text-[11px] text-white/40 font-mono">
                      {isLoadingStats ? "..." : `${stats?.email?.remaining ?? 20}/20 left today`}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Quota Progress Card */}
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/60 uppercase font-bold">
                  Daily Quota Usage ({channel})
                </span>
                <span className="font-mono text-white font-bold">
                  {currentQuota?.count ?? 0} / 20 used ({remaining} remaining)
                </span>
              </div>
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isOverQuota ? "bg-red-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, ((currentQuota?.count ?? 0) / 20) * 100)}%` }}
                />
              </div>
              {isOverQuota && (
                <p className="text-red-400 text-xs mt-1">
                  ⚠️ Selected {selectedLeads.length} leads exceeds remaining quota of {remaining} for today.
                </p>
              )}
            </div>

            {/* Selected Leads Preview */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white/60 uppercase tracking-wider">
                  Target Leads ({selectedLeads.length})
                </span>
                <span className="text-[11px] text-white/40">
                  Custom message will be used if available
                </span>
              </div>

              <div className="border border-white/10 rounded-xl overflow-hidden divide-y divide-white/5 bg-black/30 max-h-56 overflow-y-auto">
                {selectedLeads.map((lead, idx) => {
                  const targetMsg =
                    channel === "WHATSAPP"
                      ? lead.whatsappMessage || "No preloaded WhatsApp message"
                      : lead.emailContent || "No preloaded email content";

                  return (
                    <div key={lead.id || idx} className="p-3 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-white">
                          {lead.firstName} {lead.lastName || ""} •{" "}
                          <span className="text-white/40 font-normal">
                            {lead.companyName || "No Company"}
                          </span>
                        </p>
                        <p className="text-white/40 font-mono text-[11px] mt-0.5">
                          {channel === "WHATSAPP" ? lead.phone || "No phone!" : lead.email || "No email!"}
                        </p>
                        <p className="text-white/60 text-[11px] mt-1 line-clamp-1 italic">
                          &ldquo;{targetMsg}&rdquo;
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/50">
                        #{idx + 1}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-white/10 flex items-center justify-between bg-white/[0.01]">
            <div className="text-xs text-white/40">
              {channel === "WHATSAPP" && "⚡ 1.5s delay added between messages to protect account"}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                disabled={isSending}
                className="px-5 py-2.5 rounded-xl text-white/60 hover:text-white text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDispatch}
                disabled={isSending || isOverQuota || selectedLeads.length === 0}
                className="px-6 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20 flex items-center gap-2"
              >
                {isSending ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Dispatching...
                  </>
                ) : (
                  `Dispatch to ${selectedLeads.length} Leads`
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
}
