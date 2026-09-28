// src/app/dashboard/recon/components/ReconScoreCard.tsx
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

interface ReconScoreCardProps {
  recon: any;
  whatsappData?: {
    phone: string;
    whatsappUrl: string;
  };
}

export default function ReconScoreCard({ recon, whatsappData }: ReconScoreCardProps) {
  const scorecardRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Parse stored JSON calculations if available
  let parsedSurvey: any = {};
  try {
    parsedSurvey = recon.surveyJson ? JSON.parse(recon.surveyJson) : {};
  } catch (e) {
    parsedSurvey = {};
  }

  const calculation = parsedSurvey.calculation || {
    techReadinessScore: recon.techReadinessScore || 45,
    estimatedMonthlyLeak: recon.estimatedMonthlyLeak || 65000,
    breakdown: {
      aggregatorBleed: 39000,
      waitlistLoss: 57000,
      tableTurnoverLag: 12000,
      partyNoShowLoss: 15000,
      reconciliationTheftRisk: 10000,
    },
    recommendedServices: recon.recommendedServices || [
      "Direct Dine & Takeaway Web Engine (Zero Commission)",
      "Smart Waitlist & SMS/WhatsApp Queue Pager",
      "Automated WhatsApp e-Bill & Diner CRM",
    ],
  };

  // Client-side PDF generation using html2pdf.js
  const handleDownloadPdf = async () => {
    if (!scorecardRef.current) return;

    try {
      setIsGeneratingPdf(true);
      toast.loading("Generating Audit PDF...", { id: "pdf-toast" });

      // Dynamically import html2pdf in client context
      const html2pdf = (await import("html2pdf.js")).default;

      const opt = {
        margin: 10,
        filename: `${recon.businessName.replace(/[^a-zA-Z0-9]/g, "_")}_Tech_Audit_Scorecard.pdf`,
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: "#151515" },
        jsPDF: { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
      };

      await html2pdf().set(opt).from(scorecardRef.current).save();
      toast.success("PDF Downloaded successfully!", { id: "pdf-toast" });
    } catch (err: any) {
      console.error("PDF generation failed:", err);
      toast.error("Failed to generate PDF. You can also print the page directly.", { id: "pdf-toast" });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 pb-20 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          href="/dashboard/recon"
          className="text-xs font-bold text-white/50 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          ← Back to Audits Hub
        </Link>

        <div className="flex gap-2.5">
          <button
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5"
          >
            <span>📄</span>
            <span>{isGeneratingPdf ? "Creating..." : "Download PDF"}</span>
          </button>

          {whatsappData?.whatsappUrl && (
            <a
              href={whatsappData.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-1.5"
            >
              <span>📲</span>
              <span>Open in WhatsApp</span>
            </a>
          )}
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
            <span className="text-[10px] font-black uppercase tracking-widest text-red-500 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20 inline-block mb-2">
              Confidential Operational Health Check
            </span>
            <h1 className="text-2xl font-black uppercase tracking-tight">
              {recon.businessName}
            </h1>
            <p className="text-xs text-white/60 mt-1 flex items-center gap-1.5">
              <span>📍 {recon.cluster || "Kolkata Cluster"}</span>
              {recon.businessArea && <span>• {recon.businessArea}</span>}
            </p>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest block">
              Audited On
            </span>
            <span className="text-xs font-mono font-bold text-white/80">
              {new Date(recon.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </div>

        {/* Big Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Health Index Dial */}
          <div className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-white/40">
              Digital Health Index
            </span>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-4xl font-black ${
                  recon.techReadinessScore < 50 ? "text-red-400" : "text-amber-400"
                }`}
              >
                {recon.techReadinessScore}
              </span>
              <span className="text-sm font-bold text-white/30">/ 100</span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  recon.techReadinessScore < 50 ? "bg-red-500" : "bg-amber-400"
                }`}
                style={{ width: `${recon.techReadinessScore}%` }}
              />
            </div>
            <p className="text-[11px] text-white/50 pt-1">
              {recon.techReadinessScore < 50
                ? "⚠️ At severe risk of operational drag and margin compression."
                : "🟡 Moderate tech adoption with multiple profit leakages."}
            </p>
          </div>

          {/* Monthly Revenue Leak */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-red-500/10 to-black/40 border border-red-500/25 space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-red-400">
              Est. Monthly Revenue Bleed
            </span>
            <div className="text-3xl font-black text-white font-mono">
              ₹{recon.estimatedMonthlyLeak.toLocaleString("en-IN")}
              <span className="text-xs text-white/40 font-normal"> / mo</span>
            </div>
            <div className="text-[11px] text-red-300/80 leading-relaxed">
              Annualized Bleed: ~₹{(recon.estimatedMonthlyLeak * 12).toLocaleString("en-IN")}
            </div>
            <span className="inline-block text-[9px] font-black uppercase tracking-widest text-red-400 bg-red-500/20 px-2 py-0.5 rounded-full">
              🔥 Priority Optimization Target
            </span>
          </div>
        </div>

        {/* Quantified Leaks Breakdown */}
        <div className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-white/70">
            Identified Profit Bleed Areas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center text-xs">
              <span className="font-bold text-white/80">Swiggy/Zomato Commissions:</span>
              <span className="font-mono font-bold text-red-400">
                ~₹{calculation.breakdown?.aggregatorBleed?.toLocaleString("en-IN") || "35,000"}/mo
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center text-xs">
              <span className="font-bold text-white/80">Weekend Waitlist Turnaways:</span>
              <span className="font-mono font-bold text-red-400">
                ~₹{calculation.breakdown?.waitlistLoss?.toLocaleString("en-IN") || "48,000"}/mo
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center text-xs">
              <span className="font-bold text-white/80">Paper KOT Kitchen Delay:</span>
              <span className="font-mono font-bold text-red-400">
                ~₹{calculation.breakdown?.tableTurnoverLag?.toLocaleString("en-IN") || "12,000"}/mo
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center text-xs">
              <span className="font-bold text-white/80">Party & Lounge No-Shows:</span>
              <span className="font-mono font-bold text-red-400">
                ~₹{calculation.breakdown?.partyNoShowLoss?.toLocaleString("en-IN") || "15,000"}/mo
              </span>
            </div>
          </div>
        </div>

        {/* Recommended MindZed Solutions */}
        <div className="space-y-3 pt-2 border-t border-white/10">
          <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400">
            Recommended Optimization Roadmap
          </h3>
          <div className="space-y-2">
            {calculation.recommendedServices?.map((service: string, idx: number) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-white flex items-center gap-2.5"
              >
                <span className="h-5 w-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] shrink-0">
                  {idx + 1}
                </span>
                <span>{service}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Manager Open Feedback Wishlist */}
        {recon.managerWishlist && (
          <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-1.5 text-xs">
            <span className="font-bold text-white/40 uppercase text-[10px] block">
              Manager Wishlist
            </span>
            <p className="italic text-white/80">&ldquo;{recon.managerWishlist}&rdquo;</p>
          </div>
        )}

        {/* Footer Brand Seal */}
        <div className="pt-4 border-t border-white/10 flex justify-between items-center text-[10px] text-white/40 uppercase tracking-widest font-mono">
          <span>MindZed Technologies • F&B Intelligence</span>
          <span>Form #{recon.id.slice(-6).toUpperCase()}</span>
        </div>
      </div>
    </div>
  );
}
