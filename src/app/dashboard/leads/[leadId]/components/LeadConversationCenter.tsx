"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { pusherClient } from "@/lib/pusher";
import {
  sendLeadWhatsAppMessage,
  sendLeadEmailMessage,
  logInboundEmailReply,
} from "@/actions/leads/outreach.actions";
import { getLeadTargetContacts, cleanInboundEmailBody } from "@/lib/leads/contact-parser";

interface Message {
  id: string;
  channel: string;
  direction: string;
  sender: string;
  recipient: string;
  subject?: string | null;
  body: string;
  status: string;
  createdAt: string;
}

interface LeadConversationCenterProps {
  lead: any;
  initialMessages?: Message[];
}

export default function LeadConversationCenter({
  lead,
  initialMessages = [],
}: LeadConversationCenterProps) {
  const [activeTab, setActiveTab] = useState<"WHATSAPP" | "EMAIL">("WHATSAPP");
  const [messages, setMessages] = useState<Message[]>(initialMessages);

  // WhatsApp composer state
  const [waInput, setWaInput] = useState("");
  const [isSendingWa, setIsSendingWa] = useState(false);
  const waChatEndRef = useRef<HTMLDivElement>(null);

  const contacts = getLeadTargetContacts(lead);

  // Email composer state
  const [emailSubject, setEmailSubject] = useState(
    `MindZed Technologies - Opportunity for ${lead.companyName || lead.firstName}`
  );
  const [emailBody, setEmailBody] = useState(lead.emailContent || "");
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Manual Inbound Email logger state
  const [isLogEmailOpen, setIsLogEmailOpen] = useState(false);
  const [logSenderEmail, setLogSenderEmail] = useState(contacts.primaryEmail || lead.email || "");
  const [logSubject, setLogSubject] = useState("");
  const [logBody, setLogBody] = useState("");
  const [isLoggingEmail, setIsLoggingEmail] = useState(false);

  // Scroll WhatsApp to bottom on new message
  const scrollToBottom = () => {
    waChatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeTab]);

  // Subscribe to real-time Pusher updates for this specific lead
  useEffect(() => {
    if (!lead?.id) return;

    const channelName = `lead-${lead.id}`;
    const channel = pusherClient.subscribe(channelName);

    channel.bind("new-message", (newMessage: Message) => {
      setMessages((prev) => {
        // Prevent duplicate messages if already present
        if (prev.some((m) => m.id === newMessage.id)) return prev;
        return [...prev, newMessage];
      });
      if (newMessage.direction === "INBOUND") {
        toast.success(`New ${newMessage.channel.toLowerCase()} reply received!`);
      }
    });

    return () => {
      channel.unbind_all();
      pusherClient.unsubscribe(channelName);
    };
  }, [lead?.id]);

  // Filter messages by channel
  const waMessages = messages.filter((m) => m.channel === "WHATSAPP");
  const emailMessages = messages.filter((m) => m.channel === "EMAIL");

  // Send WhatsApp message handler
  const handleSendWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waInput.trim()) return;

    setIsSendingWa(true);
    try {
      const res = await sendLeadWhatsAppMessage(lead.id, waInput.trim());
      setWaInput("");
      toast.success("WhatsApp message dispatched!");
      if (res?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          return [...prev, res.message as any];
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to send WhatsApp message");
    } finally {
      setIsSendingWa(false);
    }
  };

  // Send Email message handler
  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailBody.trim()) {
      toast.error("Please enter email body content");
      return;
    }

    setIsSendingEmail(true);
    try {
      const res = await sendLeadEmailMessage(lead.id, emailSubject.trim(), emailBody.trim());
      toast.success("Email dispatched via Resend!");
      if (res?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          return [...prev, res.message as any];
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to send email");
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Log Inbound Email handler
  const handleLogInboundEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logBody.trim()) {
      toast.error("Email content is required");
      return;
    }

    setIsLoggingEmail(true);
    try {
      const res = await logInboundEmailReply(
        lead.id,
        logSenderEmail || lead.email || "lead@client.com",
        logSubject || "Re: MindZed Inquiry",
        logBody.trim()
      );
      toast.success("Inbound email reply logged!");
      setIsLogEmailOpen(false);
      setLogSubject("");
      setLogBody("");
      if (res?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          return [...prev, res.message as any];
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to log inbound email");
    } finally {
      setIsLoggingEmail(false);
    }
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[700px] shadow-2xl">
      {/* Top Channel Navigation Tabs */}
      <div className="bg-[#121214] border-b border-white/10 p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("WHATSAPP")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === "WHATSAPP"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm"
                : "text-white/40 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <span>💬</span>
            <span>WhatsApp Chat</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/30 text-emerald-300 font-mono">
              {waMessages.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("EMAIL")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === "EMAIL"
                ? "bg-blue-500/20 text-blue-400 border border-blue-500/40 shadow-sm"
                : "text-white/40 hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            <span>✉️</span>
            <span>Email Thread</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/30 text-blue-300 font-mono">
              {emailMessages.length}
            </span>
          </button>
        </div>

        {/* Live Channel Connection Indicator */}
        <div className="flex items-center gap-2 text-[11px] text-white/50 font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real-time Sync Active</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: WHATSAPP CHAT INTERFACE                                            */}
      {/* ========================================================================= */}
      {activeTab === "WHATSAPP" && (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#0c1014]">
          {/* Subheader info bar */}
          <div className="px-5 py-3 bg-[#171e24] border-b border-white/5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                {lead.firstName?.[0] || "W"}
              </div>
              <div>
                <p className="text-white font-bold">{lead.firstName} {lead.lastName || ""}</p>
                <p className="text-white/40 text-[11px] font-mono flex items-center gap-1.5 flex-wrap">
                  <span className="text-emerald-400 font-bold">WA Target:</span>
                  <span>{contacts.displayPhone || lead.phone || "No Mobile"}</span>
                  {contacts.landlines.length > 0 && (
                    <span className="text-white/30 text-[10px]">
                      (Landline: {contacts.landlines.join(", ")})
                    </span>
                  )}
                  {lead.whatsappLid && (
                    <span className="text-white/30 text-[10px]">• LID: {lead.whatsappLid.split("@")[0]}</span>
                  )}
                </p>
              </div>
            </div>

            {lead.whatsappMessage && (
              <button
                type="button"
                onClick={() => setWaInput(lead.whatsappMessage || "")}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold transition-colors"
                title="Paste preloaded custom message from CSV into composer"
              >
                📋 Use Preloaded CSV Message
              </button>
            )}
          </div>

          {/* WhatsApp Messages Scrollable Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {waMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-white/40">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-3xl mb-3">
                  💬
                </div>
                <h4 className="text-white font-bold text-sm">No WhatsApp Conversation Yet</h4>
                <p className="text-xs max-w-xs mt-1 text-white/30">
                  Send the first message below. When the lead replies on WhatsApp, their response will appear here in real-time.
                </p>
              </div>
            ) : (
              waMessages.map((msg) => {
                const isOutbound = msg.direction === "OUTBOUND";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isOutbound ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-md relative ${
                        isOutbound
                          ? "bg-[#005c4b] text-white rounded-tr-none"
                          : "bg-[#202c33] text-white rounded-tl-none border border-white/5"
                      }`}
                    >
                      {!isOutbound && (
                        <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mb-1">
                          {msg.sender}
                        </p>
                      )}
                      <p className="text-sm whitespace-pre-wrap leading-relaxed font-sora">{msg.body}</p>
                      <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-white/50 font-mono">
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        {isOutbound && <span className="text-emerald-300 font-bold">✓✓</span>}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={waChatEndRef} />
          </div>

          {/* WhatsApp Input Composer */}
          <form
            onSubmit={handleSendWhatsApp}
            className="p-3 bg-[#171e24] border-t border-white/5 flex items-center gap-3"
          >
            <textarea
              rows={1}
              value={waInput}
              onChange={(e) => setWaInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendWhatsApp(e);
                }
              }}
              placeholder={`Message ${lead.firstName} on WhatsApp... (Press Enter to send)`}
              className="flex-1 bg-[#2a3942] border border-transparent focus:border-emerald-500/50 rounded-xl px-4 py-3 text-white text-sm placeholder-white/40 focus:outline-none resize-none max-h-32 font-sora"
            />
            <button
              type="submit"
              disabled={isSendingWa || !waInput.trim()}
              className="w-12 h-12 rounded-xl bg-[#00a884] hover:bg-[#06cf9c] disabled:opacity-40 text-white flex items-center justify-center transition-all shrink-0 shadow-lg shadow-emerald-900/30"
            >
              {isSendingWa ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: EMAIL THREAD & COMPOSER INTERFACE                                  */}
      {/* ========================================================================= */}
      {activeTab === "EMAIL" && (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#0d0d0e]">
          {/* Email action subheader */}
          <div className="px-5 py-3 bg-white/5 border-b border-white/5 flex items-center justify-between text-xs flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-white/60">Primary Recipient:</span>
              <span className="text-white font-bold font-mono">
                {contacts.primaryEmail || lead.email || "No Email Provided"}
              </span>
              {contacts.alternateEmails.length > 0 && (
                <span className="text-blue-400 text-[11px] bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 font-mono">
                  CC: {contacts.alternateEmails.join(", ")}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsLogEmailOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white text-[11px] font-bold uppercase tracking-wider border border-white/10 transition-colors"
              >
                📥 Log Inbound Reply
              </button>
            </div>
          </div>

          {/* Email Conversation Thread */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {emailMessages.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center p-8 text-white/40 border border-dashed border-white/10 rounded-xl">
                <span className="text-3xl mb-2">✉️</span>
                <h4 className="text-white font-bold text-sm">No Emails Dispatched Yet</h4>
                <p className="text-xs text-white/30 mt-1">
                  Use the composer below to send personalized outreach via Resend.
                </p>
              </div>
            ) : (
              emailMessages.map((msg) => {
                const isOutbound = msg.direction === "OUTBOUND";
                return (
                  <div
                    key={msg.id}
                    className={`border rounded-2xl p-5 shadow-md ${
                      isOutbound
                        ? "bg-white/[0.03] border-blue-500/20"
                        : "bg-emerald-500/[0.04] border-emerald-500/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4 mb-2 pb-2 border-b border-white/5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                              isOutbound
                                ? "bg-blue-500/20 text-blue-400"
                                : "bg-emerald-500/20 text-emerald-400"
                            }`}
                          >
                            {msg.direction}
                          </span>
                          <h4 className="text-white font-bold text-sm">{msg.subject || "No Subject"}</h4>
                        </div>
                        <p className="text-white/40 text-xs mt-1">
                          From: <span className="text-white/70">{msg.sender}</span> • To: <span className="text-white/70">{msg.recipient}</span>
                        </p>
                      </div>
                      <span className="text-white/30 text-[11px] font-mono shrink-0">
                        {new Date(msg.createdAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </div>
                    <p className="text-white/90 text-sm whitespace-pre-wrap leading-relaxed mt-2 font-sora">
                      {cleanInboundEmailBody(msg.body)}
                    </p>
                  </div>
                );
              })
            )}

            {/* Email Composer Box */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span>✍️</span> Compose Outreach Email
                </h3>
                {lead.emailContent && (
                  <button
                    type="button"
                    onClick={() => setEmailBody(lead.emailContent || "")}
                    className="text-[11px] text-blue-400 hover:text-blue-300 font-bold"
                  >
                    📋 Insert CSV Email Template
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Subject Line"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500/50 font-sora"
                />
                <textarea
                  rows={4}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder="Write your email outreach message..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500/50 resize-y font-sora leading-relaxed"
                />
                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-white/30">
                    Dispatched from: <span className="font-mono text-white/50">hello@mindzed.tech</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleSendEmail}
                    disabled={isSendingEmail || !emailBody.trim() || !lead.email}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
                  >
                    {isSendingEmail ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Sending Email...
                      </>
                    ) : (
                      "Dispatch Email"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Inbound Email Modal */}
      <AnimatePresence>
        {isLogEmailOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121214] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-white font-bold text-sm uppercase tracking-wider">
                  Log Inbound Email Reply
                </h3>
                <button
                  onClick={() => setIsLogEmailOpen(false)}
                  className="text-white/40 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">
                    Sender Email
                  </label>
                  <input
                    type="email"
                    value={logSenderEmail}
                    onChange={(e) => setLogSenderEmail(e.target.value)}
                    placeholder="client@company.com"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-white text-xs font-sora focus:outline-none focus:border-blue-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={logSubject}
                    onChange={(e) => setLogSubject(e.target.value)}
                    placeholder="Re: Proposal discussion"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-white text-xs font-sora focus:outline-none focus:border-blue-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">
                    Message Body
                  </label>
                  <textarea
                    rows={5}
                    value={logBody}
                    onChange={(e) => setLogBody(e.target.value)}
                    placeholder="Paste the reply received from the client..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs font-sora leading-relaxed focus:outline-none focus:border-blue-500/50 resize-y"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  onClick={() => setIsLogEmailOpen(false)}
                  className="text-xs text-white/60 hover:text-white uppercase font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogInboundEmail}
                  disabled={isLoggingEmail || !logBody.trim()}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase rounded-xl"
                >
                  {isLoggingEmail ? "Saving..." : "Save to Thread"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
