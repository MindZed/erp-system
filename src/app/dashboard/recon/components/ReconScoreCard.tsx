// src/app/dashboard/recon/components/ReconScoreCard.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteFieldRecon, sendReconEmail, sendReconWhatsAppDirect } from "@/actions/recon/recon.actions";
import toast from "react-hot-toast";
import QRCode from "qrcode";
import MindZedAuditPdfDocument from "./MindZedAuditPdfDocument";

interface ReconScoreCardProps {
  recon: any;
  whatsappData?: {
    phone: string;
    whatsappUrl: string;
  };
  waStatus?: {
    connected: boolean;
    phoneNumber: string | null;
  };
}

export default function ReconScoreCard({ recon, whatsappData, waStatus }: ReconScoreCardProps) {
  const router = useRouter();
  const scorecardRef = useRef<HTMLDivElement>(null);
  const pdfTemplateRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [whatsappSentSuccess, setWhatsappSentSuccess] = useState(false);
  const [isPreviewPdfOpen, setIsPreviewPdfOpen] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | undefined>();

  // Generate live QR code for MindZed Backlink
  useEffect(() => {
    QRCode.toDataURL("https://mindzed.tech?utm_source=field_recon&utm_medium=audit_pdf", {
      margin: 1,
      width: 120,
      color: {
        dark: "#ffffff",
        light: "#141417",
      },
    })
      .then(setQrCodeUrl)
      .catch((err) => console.warn("QR code generation issue:", err));
  }, []);

  // Email modal state
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState(recon.contactEmail || "");
  const [emailNotes, setEmailNotes] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Parse stored JSON calculations and answers
  let parsedSurvey: any = {};
  try {
    parsedSurvey = recon.surveyJson ? JSON.parse(recon.surveyJson) : {};
  } catch (e) {
    parsedSurvey = {};
  }

  const calculation = parsedSurvey.calculation || {
    techReadinessScore: recon.techReadinessScore || 50,
    flaggedBottlenecks: [],
    recommendedServices: recon.recommendedServices || [
      "Direct Dine & Takeaway Web Engine (Zero Commission)",
      "Smart Waitlist & SMS/WhatsApp Queue Pager",
      "Automated WhatsApp e-Bill & Diner CRM",
    ],
  };

  const rawAnswers = parsedSurvey.answers || {};

  // Delete submission
  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete the audit for "${recon.businessName}"? This cannot be undone.`)) {
      return;
    }

    try {
      setIsDeleting(true);
      const res = await deleteFieldRecon(recon.id);
      if (res.success) {
        toast.success("Audit deleted successfully");
        router.push("/dashboard/recon");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete audit");
      setIsDeleting(false);
    }
  };

  // Dispatch Email
  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailRecipient.trim()) {
      toast.error("Please enter a recipient email");
      return;
    }

    try {
      setIsSendingEmail(true);
      const res = await sendReconEmail(recon.id, emailRecipient.trim(), emailNotes.trim() || undefined);
      if (res.success) {
        toast.success(`Audit summary dispatched to ${emailRecipient}!`);
        setIsEmailModalOpen(false);
      } else {
        toast.error(res.error || "Failed to send email");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to send email");
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Dispatch WhatsApp directly via built-in manager
  const handleDirectWhatsApp = async () => {
    try {
      setIsSendingWhatsApp(true);
      const res = await sendReconWhatsAppDirect(recon.id);
      if (res.success) {
        setWhatsappSentSuccess(true);
        toast.success(`📲 Scorecard dispatched via MindZed WhatsApp Bot to ${res.phone}!`);
      } else {
        if (res.fallbackUrl) {
          toast(res.message || "WhatsApp Bot offline on server. Opening WhatsApp link...", {
            icon: "ℹ️",
            duration: 5000,
          });
          window.open(res.fallbackUrl, "_blank");
        } else {
          toast.error(res.message || res.error || "Failed to send WhatsApp message");
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to dispatch WhatsApp message");
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  // Client-side PDF generation using html2pdf.js
  const handleDownloadPdf = async () => {
    const targetElement = pdfTemplateRef.current || scorecardRef.current;
    if (!targetElement) return;

    try {
      setIsGeneratingPdf(true);
      toast.loading("Generating MindZed Executive PDF...", { id: "pdf-toast" });

      const html2pdf = (await import("html2pdf.js")).default;

      const opt = {
        margin: [6, 6, 6, 6] as [number, number, number, number],
        filename: `${recon.businessName.replace(/[^a-zA-Z0-9]/g, "_")}_MindZed_Audit_Report.pdf`,
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: "#0c0c0e", logging: false },
        jsPDF: { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
      };

      await html2pdf().set(opt).from(targetElement).save();
      toast.success("MindZed Audit PDF Downloaded!", { id: "pdf-toast" });
    } catch (err: any) {
      console.error("PDF generation failed:", err);
      toast.error("Failed to generate PDF.", { id: "pdf-toast" });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-20 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          href="/dashboard/recon"
          className="text-xs font-bold text-white/50 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          ← Back to Recon Hub
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Delete Option */}
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Delete this survey"
          >
            <span>🗑️</span>
            <span>{isDeleting ? "Deleting..." : "Delete"}</span>
          </button>

          {/* Email Option */}
          <button
            onClick={() => setIsEmailModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <span>📧</span>
            <span>Send Email</span>
          </button>

          {/* Custom MindZed PDF Preview */}
          <button
            onClick={() => setIsPreviewPdfOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold transition-all flex items-center gap-1.5 border border-red-500/25 cursor-pointer"
            title="Preview MindZed custom themed PDF report with logo, theme & backlinks"
          >
            <span>📄</span>
            <span>MindZed PDF</span>
          </button>

          {/* PDF Download */}
          <button
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <span>⬇️</span>
            <span>{isGeneratingPdf ? "Creating..." : "Download"}</span>
          </button>

          {/* Direct Built-in WhatsApp Dispatch */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDirectWhatsApp}
              disabled={isSendingWhatsApp}
              className={`px-4 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg flex items-center gap-2 ${
                whatsappSentSuccess
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20"
                  : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/25"
              }`}
              title="Dispatch directly via MindZed built-in WhatsApp Manager"
            >
              <span>📲</span>
              <span>
                {isSendingWhatsApp
                  ? "Sending..."
                  : whatsappSentSuccess
                  ? "Sent via Bot ✓"
                  : "Send via Bot"}
              </span>
              <span
                className={`h-2 w-2 rounded-full ${
                  waStatus?.connected
                    ? "bg-white animate-pulse"
                    : "bg-amber-300"
                }`}
                title={waStatus?.connected ? "Bot Connected" : "Bot Offline (Fallback)"}
              />
            </button>

            {whatsappData?.whatsappUrl && (
              <a
                href={whatsappData.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white text-xs transition-all border border-white/10"
                title="Open via WhatsApp Web manually"
              >
                ↗
              </a>
            )}
          </div>
        </div>
      </div>

      {/* The Printable / PDF Container */}
      <div
        ref={scorecardRef}
        className="bg-zGrey-1 border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-white"
      >
        {/* Executive Header */}
        <div className="border-b border-white/10 pb-5 flex flex-wrap justify-between items-start gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 inline-block mb-2">
              Confidential Hospitality Operational Audit
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              {recon.businessName}
            </h1>
            <p className="text-xs text-white/60 mt-1 flex flex-wrap items-center gap-2">
              <span>📍 {recon.cluster || "Kolkata Cluster"}</span>
              {recon.businessArea && <span>• {recon.businessArea}</span>}
              {recon.managerName && <span>• Manager: {recon.managerName}</span>}
            </p>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest block">
              Survey Date
            </span>
            <span className="text-xs font-mono font-bold text-white/80">
              {new Date(recon.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            {recon.conductedBy?.name && (
              <span className="text-[10px] text-white/40 block mt-0.5">
                Auditor: {recon.conductedBy.name}
              </span>
            )}
          </div>
        </div>

        {/* Digital Health Index Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Health Index Dial */}
          <div className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-wider text-white/40">
                Digital Health Index
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  recon.techReadinessScore < 50
                    ? "bg-red-500/20 text-red-400 border border-red-500/30"
                    : "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                }`}
              >
                {recon.techReadinessScore < 50 ? "High Operational Friction" : "Moderate Adoption"}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span
                className={`text-4xl font-black font-mono ${
                  recon.techReadinessScore < 50 ? "text-red-400" : "text-amber-400"
                }`}
              >
                {recon.techReadinessScore}
              </span>
              <span className="text-sm font-bold text-white/30">/ 100</span>
            </div>

            <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  recon.techReadinessScore < 50 ? "bg-red-500" : "bg-amber-400"
                }`}
                style={{ width: `${recon.techReadinessScore}%` }}
              />
            </div>

            <p className="text-[11px] text-white/50 leading-relaxed">
              Based on automation level across billing, table-to-kitchen transmission, aggregator margins, and customer data systems.
            </p>
          </div>

          {/* Quick Contact & Follow Up */}
          <div className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-white/40 block">
              Verified Contact Details
            </span>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-white/50">WhatsApp / Phone:</span>
                <span className="font-mono font-bold text-white">
                  {recon.contactWhatsapp || recon.contactPhone || "Not provided"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Email:</span>
                <span className="font-mono text-white/90">
                  {recon.contactEmail || "Not provided"}
                </span>
              </div>
              {recon.address && (
                <div className="flex justify-between">
                  <span className="text-white/50">Address:</span>
                  <span className="font-mono text-white/90 text-right max-w-[200px] truncate" title={recon.address}>
                    {recon.address}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-white/50">Primary Hook:</span>
                <span className="font-bold text-emerald-400">
                  {recon.primaryHook || "0% Commission Direct Ordering"}
                </span>
              </div>
              {recon.followUpDate && (
                <div className="flex justify-between pt-1 border-t border-white/5">
                  <span className="text-white/50">Follow-up Demo:</span>
                  <span className="font-bold text-amber-300">
                    {new Date(recon.followUpDate).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Identified Bottlenecks */}
        {calculation.flaggedBottlenecks && calculation.flaggedBottlenecks.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
              Identified Operational Friction Areas ({calculation.flaggedBottlenecks.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {calculation.flaggedBottlenecks.map((bottleneck: string, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-center gap-2.5"
                >
                  <span className="text-red-400 font-bold shrink-0">⚠️</span>
                  <span>{bottleneck}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommended Solutions */}
        <div className="space-y-3 pt-2 border-t border-white/10">
          <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400">
            Recommended Optimization Roadmap
          </h3>
          <div className="space-y-2">
            {(calculation.recommendedServices || recon.recommendedServices || []).map(
              (service: string, idx: number) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-white flex items-center gap-2.5"
                >
                  <span className="h-5 w-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] shrink-0">
                    {idx + 1}
                  </span>
                  <span>{service}</span>
                </div>
              )
            )}
          </div>
        </div>

        {/* Complete Survey Response Breakdown */}
        {Object.keys(rawAnswers).length > 0 && (
          <div className="space-y-3 pt-3 border-t border-white/10">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black uppercase tracking-wider text-white/70">
                Audit Questionnaire Responses
              </h3>
              <span className="text-[10px] text-white/40 uppercase font-mono">
                {Object.keys(rawAnswers).length} Questions Recorded
              </span>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {Object.entries(rawAnswers).map(([qKey, val]: [string, any], idx) => {
                if (typeof val === "object" || !val) return null;
                return (
                  <div
                    key={qKey}
                    className="p-3 rounded-xl bg-black/40 border border-white/10 flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-xs"
                  >
                    <span className="text-white/60 font-medium">
                      Item {idx + 1}:
                    </span>
                    <span className="font-bold text-white bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 text-right">
                      {String(val)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Manager Open Feedback Wishlist */}
        {recon.managerWishlist && (
          <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-1.5 text-xs">
            <span className="font-bold text-white/40 uppercase text-[10px] block">
              Manager Wishlist
            </span>
            <p className="italic text-white/90">&ldquo;{recon.managerWishlist}&rdquo;</p>
          </div>
        )}

        {/* Surveyor Internal Notes */}
        {recon.surveyorNotes && (
          <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-1.5 text-xs">
            <span className="font-bold text-white/40 uppercase text-[10px] block">
              Surveyor Field Notes
            </span>
            <p className="text-white/80">{recon.surveyorNotes}</p>
          </div>
        )}

        {/* Footer Brand Seal */}
        <div className="pt-4 border-t border-white/10 flex justify-between items-center text-[10px] text-white/40 uppercase tracking-widest font-mono">
          <span>MindZed Technologies • F&B Ground Audit</span>
          <span>Form #{recon.id.slice(-6).toUpperCase()}</span>
        </div>
      </div>

      {/* Dispatch Email Modal */}
      {isEmailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-zGrey-1 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-start border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-blue-400 block">
                  Email Dispatch
                </span>
                <h3 className="text-base font-black text-white uppercase">
                  Send Audit Report via Email
                </h3>
              </div>
              <button
                onClick={() => setIsEmailModalOpen(false)}
                className="text-white/40 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendEmail} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-white/70 mb-1">
                  Recipient Email *
                </label>
                <input
                  type="email"
                  value={emailRecipient}
                  onChange={(e) => setEmailRecipient(e.target.value)}
                  placeholder="manager@cafe.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:border-blue-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white/70 mb-1">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={emailNotes}
                  onChange={(e) => setEmailNotes(e.target.value)}
                  placeholder="Add a personalized note to the manager..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:border-blue-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEmailModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 text-white text-xs font-bold hover:bg-white/20"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingEmail || !emailRecipient.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white text-xs font-bold transition-all"
                >
                  {isSendingEmail ? "Sending..." : "Send Audit Email"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Hidden container for crisp A4 PDF export */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none opacity-0">
        <div ref={pdfTemplateRef}>
          <MindZedAuditPdfDocument
            recon={recon}
            calculation={calculation}
            qrCodeUrl={qrCodeUrl}
          />
        </div>
      </div>

      {/* 📄 PREVIEW MINDZED CUSTOM THEMED PDF MODAL */}
      {isPreviewPdfOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#111114] border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex flex-wrap justify-between items-start gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-red-500 block">
                  MindZed Custom PDF Engine • Live Demo
                </span>
                <h3 className="text-lg font-black text-white uppercase tracking-tight">
                  Executive Audit Report Preview
                </h3>
                <p className="text-xs text-white/50">
                  Engineered with MindZed proprietary glyph, titanium-dark cyber-luxe theme, verified audit seal, and backlinks to mindzed.tech.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadPdf}
                  disabled={isGeneratingPdf}
                  className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-lg shadow-red-500/20 cursor-pointer"
                >
                  <span>⬇️</span>
                  <span>{isGeneratingPdf ? "Exporting..." : "Download PDF"}</span>
                </button>
                <button
                  onClick={() => setIsPreviewPdfOpen(false)}
                  className="p-2 text-white/40 hover:text-white rounded-xl hover:bg-white/10 text-sm cursor-pointer"
                  title="Close preview"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Scrollable Document Container */}
            <div className="max-h-[72vh] overflow-y-auto overflow-x-auto p-4 bg-black/80 rounded-2xl border border-white/10 flex justify-center">
              <div className="shadow-2xl rounded-2xl overflow-hidden border border-white/15 transform scale-[0.8] sm:scale-95 md:scale-100 origin-top">
                <MindZedAuditPdfDocument
                  recon={recon}
                  calculation={calculation}
                  qrCodeUrl={qrCodeUrl}
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-[11px] text-white/40 pt-2 border-t border-white/5 font-mono">
              <span>Paper Size: ISO A4 (210 x 297mm) • High DPI</span>
              <span>Backlink Target: https://mindzed.tech</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
