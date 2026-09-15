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

/**
 * Resolves preloaded proposal message from lead properties or customFields JSON
 */
function getResolvedLeadMessage(lead: any, channel: "WHATSAPP" | "EMAIL"): string {
  if (channel === "WHATSAPP") {
    if (lead.whatsappMessage?.trim()) return lead.whatsappMessage.trim();
    if (lead.customFields) {
      try {
        const cf = typeof lead.customFields === "string" ? JSON.parse(lead.customFields) : lead.customFields;
        return (
          cf["Custom WhatsApp Outreach Message"] ||
          cf["Custom WhatsApp"] ||
          cf["WhatsApp Message"] ||
          cf["whatsappMessage"] ||
          ""
        ).trim();
      } catch {}
    }
    return "";
  } else {
    if (lead.emailContent?.trim()) return lead.emailContent.trim();
    if (lead.customFields) {
      try {
        const cf = typeof lead.customFields === "string" ? JSON.parse(lead.customFields) : lead.customFields;
        return (
          cf["Custom Outreach Email"] ||
          cf["Custom Email"] ||
          cf["Email Content"] ||
          cf["emailContent"] ||
          ""
        ).trim();
      } catch {}
    }
    return "";
  }
}

function interpolateText(text: string, lead: any): string {
  if (!text) return "";
  return text
    .replace(/\{firstName\}/gi, lead.firstName || "")
    .replace(/\{lastName\}/gi, lead.lastName || "")
    .replace(/\{name\}/gi, `${lead.firstName} ${lead.lastName || ""}`.trim())
    .replace(/\{companyName\}/gi, lead.companyName || "your organization");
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

  // Mode: "PRELOADED" (from CSV/lead profile) or "TEMPLATE" (compose with variables)
  const [messageMode, setMessageMode] = useState<"PRELOADED" | "TEMPLATE">("PRELOADED");
  const [templateSubject, setTemplateSubject] = useState(
    "MindZed Technologies - Strategic Partnership for {companyName}"
  );
  const [templateBody, setTemplateBody] = useState("");

  useEffect(() => {
    if (isOpen) {
      setIsLoadingStats(true);
      getDailyOutreachStats()
        .then((s) => setStats(s))
        .catch(() => toast.error("Failed to load daily outreach quota"))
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

    if (messageMode === "TEMPLATE" && !templateBody.trim()) {
      toast.error("Please enter your template message body.");
      return;
    }

    setIsSending(true);

    try {
      const leadIds = selectedLeads.map((l) => l.id);
      const templateOverride =
        messageMode === "TEMPLATE"
          ? {
              subject: channel === "EMAIL" ? templateSubject : undefined,
              body: templateBody,
            }
          : undefined;

      const result = await sendBulkOutbound(leadIds, channel, templateOverride);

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
                <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2 font-clash">
                  <span>🚀</span> Bulk Outbound Dispatcher
                </h2>
                <p className="text-white/40 text-xs mt-1 font-sora">
                  Dispatch personalized proposals to up to 20 leads per day.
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
            <div className="p-6 overflow-y-auto space-y-5 flex-1 font-sora">
              {/* Channel Switcher */}
              <div>
                <label className="text-xs font-bold text-white/60 uppercase mb-2 block font-clash">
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
                      <p className="font-bold text-sm text-white font-clash">WhatsApp</p>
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
                      <p className="font-bold text-sm text-white font-clash">Email (Resend)</p>
                      <p className="text-[11px] text-white/40 font-mono">
                        {isLoadingStats ? "..." : `${stats?.email?.remaining ?? 20}/20 left today`}
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Quota Usage Bar */}
              <div className="bg-white/5 border border-white/10 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white/60 uppercase font-bold font-clash">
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

              {/* Message Mode Switcher */}
              <div className="bg-white/[0.03] border border-white/5 p-3.5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white/60 uppercase font-clash">
                    Message Content Source
                  </span>
                  <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/10 text-xs">
                    <button
                      type="button"
                      onClick={() => setMessageMode("PRELOADED")}
                      className={`px-3 py-1 rounded-md transition-all font-semibold ${
                        messageMode === "PRELOADED"
                          ? "bg-white/20 text-white shadow-sm"
                          : "text-white/40 hover:text-white"
                      }`}
                    >
                      Preloaded Proposals (CSV)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMessageMode("TEMPLATE")}
                      className={`px-3 py-1 rounded-md transition-all font-semibold ${
                        messageMode === "TEMPLATE"
                          ? "bg-white/20 text-white shadow-sm"
                          : "text-white/40 hover:text-white"
                      }`}
                    >
                      Compose Template
                    </button>
                  </div>
                </div>

                {/* Template Composer (when in TEMPLATE mode) */}
                {messageMode === "TEMPLATE" && (
                  <div className="space-y-3 pt-2">
                    {channel === "EMAIL" && (
                      <div>
                        <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">
                          Email Subject Line
                        </label>
                        <input
                          type="text"
                          value={templateSubject}
                          onChange={(e) => setTemplateSubject(e.target.value)}
                          placeholder="Proposal for {companyName}"
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-white text-xs font-sora focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold text-white/40 uppercase block">
                          Message Body (Supports &#123;firstName&#125;, &#123;companyName&#125;)
                        </label>
                        <div className="flex items-center gap-1.5 text-[10px] text-white/40">
                          <button
                            type="button"
                            onClick={() => setTemplateBody((prev) => prev + " {firstName}")}
                            className="bg-white/5 hover:bg-white/10 px-1.5 py-0.5 rounded border border-white/10 text-blue-400"
                          >
                            +&#123;firstName&#125;
                          </button>
                          <button
                            type="button"
                            onClick={() => setTemplateBody((prev) => prev + " {companyName}")}
                            className="bg-white/5 hover:bg-white/10 px-1.5 py-0.5 rounded border border-white/10 text-emerald-400"
                          >
                            +&#123;companyName&#125;
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={4}
                        value={templateBody}
                        onChange={(e) => setTemplateBody(e.target.value)}
                        placeholder={`Write your ${channel.toLowerCase()} proposal message...`}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs font-sora leading-relaxed focus:outline-none focus:border-blue-500/50 resize-y"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Selected Leads Preview */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-white/60 uppercase tracking-wider font-clash">
                    Target Leads ({selectedLeads.length})
                  </span>
                  <span className="text-[11px] text-white/40">
                    {messageMode === "PRELOADED"
                      ? "Custom proposals loaded from CSV"
                      : "Personalized template preview"}
                  </span>
                </div>

                <div className="border border-white/10 rounded-xl overflow-hidden divide-y divide-white/5 bg-black/30 max-h-60 overflow-y-auto">
                  {selectedLeads.map((lead, idx) => {
                    const preloadedMsg = getResolvedLeadMessage(lead, channel);
                    const displayMsg =
                      messageMode === "TEMPLATE"
                        ? interpolateText(templateBody, lead) || "Type your template above to preview..."
                        : preloadedMsg || "No preloaded message found for this lead";

                    const hasMessage = messageMode === "TEMPLATE" ? !!templateBody.trim() : !!preloadedMsg;

                    return (
                      <div key={lead.id || idx} className="p-3 flex items-start justify-between gap-3 text-xs">
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-white truncate">
                            {lead.firstName} {lead.lastName || ""} •{" "}
                            <span className="text-white/40 font-normal">
                              {lead.companyName || "No Company"}
                            </span>
                          </p>
                          <p className="text-white/40 font-mono text-[11px] mt-0.5">
                            {channel === "WHATSAPP" ? lead.phone || "No phone!" : lead.email || "No email!"}
                          </p>
                          <p
                            className={`text-[11px] mt-1 line-clamp-2 italic font-sora ${
                              hasMessage ? "text-white/70" : "text-amber-400/80 font-bold"
                            }`}
                          >
                            &ldquo;{displayMsg}&rdquo;
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/50 font-mono">
                          #{idx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-white/10 flex items-center justify-between bg-white/[0.01]">
              <div className="text-xs text-white/40 font-sora">
                {channel === "WHATSAPP" && "⚡ 1.5s delay pacing active between sends"}
                {channel === "EMAIL" && "⚡ Dispatched via Resend with DKIM authentication"}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={onClose}
                  disabled={isSending}
                  className="px-5 py-2.5 rounded-xl text-white/60 hover:text-white text-xs font-bold uppercase tracking-wider transition-colors font-sora"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDispatch}
                  disabled={isSending || isOverQuota || selectedLeads.length === 0}
                  className="px-6 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20 flex items-center gap-2 font-sora"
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
