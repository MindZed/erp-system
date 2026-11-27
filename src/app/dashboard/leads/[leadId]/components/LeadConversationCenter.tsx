"use client";

import { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { pusherClient } from "@/lib/pusher";
import {
  sendLeadWhatsAppMessage,
  sendLeadEmailMessage,
  logInboundEmailReply,
} from "@/actions/leads/outreach.actions";
import { getLeadTargetContacts } from "@/lib/leads/contact-parser";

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

  const scrollToBottom = () => {
    waChatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeTab]);

  // Subscribe to real-time Pusher updates
  useEffect(() => {
    if (!lead?.id) return;

    const channelName = `lead-${lead.id}`;
    const channel = pusherClient.subscribe(channelName);

    channel.bind("new-message", (newMessage: Message) => {
      setMessages((prev) => {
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

  const waMessages = messages.filter((m) => m.channel === "WHATSAPP");
  const emailMessages = messages.filter((m) => m.channel === "EMAIL");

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
    <div className="bg-surface-panel rounded-xl overflow-hidden flex flex-col h-[660px]">
      {/* Top Channel Navigation Tabs */}
      <div className="bg-surface-elevated/50 border-b border-border-subtle p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("WHATSAPP")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === "WHATSAPP"
                ? "bg-status-success/20 text-status-success border border-status-success/40 shadow-sm"
                : "text-text-muted hover:text-text-primary hover:bg-surface-card border border-transparent"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">chat</span>
            <span>WhatsApp Meta API</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-status-success/30 text-status-success font-data-mono">
              {waMessages.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("EMAIL")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === "EMAIL"
                ? "bg-status-info/20 text-status-info border border-status-info/40 shadow-sm"
                : "text-text-muted hover:text-text-primary hover:bg-surface-card border border-transparent"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">mail</span>
            <span>Resend Cold Email</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-status-info/30 text-status-info font-data-mono">
              {emailMessages.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-text-muted font-data-mono">
          <span className="w-2 h-2 rounded-full bg-status-success" />
          <span>Real-time Active</span>
        </div>
      </div>

      {/* TAB 1: WHATSAPP CHAT */}
      {activeTab === "WHATSAPP" && (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0714]">
          {/* Subheader info bar */}
          <div className="px-4 py-2.5 bg-surface-card border-b border-border-subtle flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-status-success/20 text-status-success flex items-center justify-center font-bold text-xs">
                {lead.firstName?.[0] || "W"}
              </div>
              <div className="flex flex-col">
                <span className="text-text-primary font-semibold text-xs leading-tight">
                  {lead.firstName} {lead.lastName || ""}
                </span>
                <span className="text-text-muted text-[11px] font-data-mono">
                  Target: {contacts.displayPhone || lead.phone || "No Mobile Number"}
                </span>
              </div>
            </div>

            {lead.whatsappMessage && (
              <button
                type="button"
                onClick={() => setWaInput(lead.whatsappMessage || "")}
                className="px-2.5 py-1 rounded-md bg-surface-elevated hover:bg-surface-card border border-border-subtle text-text-primary text-[11px] font-medium transition-colors"
                title="Paste preloaded custom message into composer"
              >
                Insert CSV Template
              </button>
            )}
          </div>

          {/* WhatsApp Messages Scrollable Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {waMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-text-muted">
                <span className="material-symbols-outlined text-[36px] text-text-muted mb-2">chat</span>
                <h4 className="text-text-primary font-semibold text-xs">No WhatsApp messages yet</h4>
                <p className="text-[11px] max-w-xs mt-1 text-text-muted">
                  Send the initial message below. Inbound replies from the lead will sync in real-time.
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
                      className={`max-w-[78%] rounded-xl px-3.5 py-2.5 shadow-sm text-xs ${
                        isOutbound
                          ? "bg-action-red/15 text-text-primary rounded-br-none border border-action-red/30"
                          : "bg-surface-elevated text-text-primary rounded-bl-none border border-border-subtle"
                      }`}
                    >
                      {!isOutbound && (
                        <p className="text-[10px] text-status-success font-semibold uppercase tracking-wider mb-1">
                          {msg.sender}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap leading-relaxed font-body">{msg.body}</p>
                      <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-text-muted font-data-mono">
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {isOutbound && <span className="text-status-success font-bold">✓✓</span>}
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
            className="p-3 bg-surface-card border-t border-border-subtle flex items-center gap-2"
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
              className="flex-1 bg-surface-panel border border-border-subtle focus:border-border-accent rounded-lg px-3 py-2 text-text-primary text-xs placeholder:text-text-muted focus:outline-none resize-none max-h-24 font-body"
            />
            <button
              type="submit"
              disabled={isSendingWa || !waInput.trim()}
              className="h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover disabled:opacity-40 text-white font-semibold text-xs flex items-center justify-center transition-all shrink-0 shadow-sm"
            >
              {isSendingWa ? (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span className="material-symbols-outlined text-[16px]">send</span>
              )}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: EMAIL THREAD & COMPOSER */}
      {activeTab === "EMAIL" && (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0714]">
          {/* Email action subheader */}
          <div className="px-4 py-2.5 bg-surface-card border-b border-border-subtle flex items-center justify-between text-xs flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-text-muted">Recipient:</span>
              <span className="text-text-primary font-semibold font-data-mono">
                {contacts.primaryEmail || lead.email || "No Email Provided"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsLogEmailOpen(true)}
              className="px-2.5 py-1 rounded bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary text-[11px] font-medium border border-border-subtle transition-colors"
            >
              Log Inbound Reply
            </button>
          </div>

          {/* Email Conversation Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {emailMessages.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-center p-6 text-text-muted border border-dashed border-border-subtle rounded-xl m-4">
                <span className="material-symbols-outlined text-[32px] text-text-muted mb-1">mail</span>
                <h4 className="text-text-primary font-semibold text-xs">No emails dispatched yet</h4>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Send a personalized cold outreach email using the composer below.
                </p>
              </div>
            ) : (
              emailMessages.map((msg) => {
                const isOutbound = msg.direction === "OUTBOUND";
                return (
                  <div
                    key={msg.id}
                    className={`border rounded-xl p-3.5 shadow-sm ${
                      isOutbound
                        ? "bg-surface-card border-border-subtle"
                        : "bg-surface-elevated border-status-success/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2 pb-2 border-b border-border-subtle text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded font-data-mono ${
                              isOutbound
                                ? "bg-status-info/20 text-status-info"
                                : "bg-status-success/20 text-status-success"
                            }`}
                          >
                            {msg.direction}
                          </span>
                          <span className="font-semibold text-text-primary text-xs">
                            {msg.subject || "(No Subject)"}
                          </span>
                        </div>
                        <p className="text-[10px] text-text-muted mt-0.5 font-data-mono">
                          From: {msg.sender} &nbsp;•&nbsp; To: {msg.recipient}
                        </p>
                      </div>
                      <span className="text-[10px] text-text-muted font-data-mono">
                        {new Date(msg.createdAt).toLocaleDateString("en-GB")}
                      </span>
                    </div>

                    <div className="text-xs text-text-secondary whitespace-pre-wrap font-body leading-relaxed">
                      {msg.body}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Email Outbound Composer */}
          <form onSubmit={handleSendEmail} className="p-3 bg-surface-card border-t border-border-subtle space-y-2">
            <input
              type="text"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              placeholder="Subject..."
              className="w-full h-8 px-2.5 rounded bg-surface-panel border border-border-subtle text-text-primary text-xs focus:outline-none focus:border-border-accent"
            />
            <div className="flex gap-2">
              <textarea
                rows={2}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                placeholder="Compose outreach email via Resend..."
                className="flex-1 p-2 rounded bg-surface-panel border border-border-subtle text-text-primary text-xs focus:outline-none focus:border-border-accent resize-none font-body"
              />
              <button
                type="submit"
                disabled={isSendingEmail || !emailBody.trim()}
                className="px-4 bg-action-red hover:bg-action-red-hover disabled:opacity-40 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0 transition-colors"
              >
                {isSendingEmail ? "Sending..." : "Dispatch"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Inbound Email Modal */}
      {isLogEmailOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-surface-panel border border-border-subtle p-5 rounded-2xl shadow-2xl w-full max-w-md">
            <h3 className="font-display text-sm font-semibold text-text-primary mb-3">
              Log Inbound Email Reply
            </h3>
            <form onSubmit={handleLogInboundEmail} className="space-y-3">
              <div>
                <label className="block text-[11px] text-text-muted mb-1 font-body-sm">
                  Sender Email
                </label>
                <input
                  type="email"
                  required
                  value={logSenderEmail}
                  onChange={(e) => setLogSenderEmail(e.target.value)}
                  className="w-full h-8 px-2.5 rounded bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-text-muted mb-1 font-body-sm">
                  Subject
                </label>
                <input
                  type="text"
                  value={logSubject}
                  onChange={(e) => setLogSubject(e.target.value)}
                  placeholder="Re: ..."
                  className="w-full h-8 px-2.5 rounded bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-text-muted mb-1 font-body-sm">
                  Email Body
                </label>
                <textarea
                  rows={4}
                  required
                  value={logBody}
                  onChange={(e) => setLogBody(e.target.value)}
                  className="w-full p-2.5 rounded bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none font-body"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setIsLogEmailOpen(false)}
                  className="px-3 py-1.5 rounded text-xs text-text-muted hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoggingEmail}
                  className="px-4 py-1.5 bg-action-red text-white text-xs font-semibold rounded hover:bg-action-red-hover transition-colors"
                >
                  {isLoggingEmail ? "Logging..." : "Save Reply"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
