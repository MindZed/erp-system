// src/app/dashboard/recon/components/ReconSurveyForm.tsx
"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ParsedSurveyTemplate, ReconClusterItem, SurveyQuestion } from "@/lib/recon/types";
import { calculateReconScores } from "@/lib/recon/scoring-engine";
import {
  submitFieldRecon,
  sendReconWhatsAppDirect,
  sendReconEmail,
  generateWhatsAppScorecard,
  getOrGenerateReconAiDiagnostic,
  saveReconPdf,
} from "@/actions/recon/recon.actions";
import MindZedAuditPdfDocument from "./MindZedAuditPdfDocument";
import toast from "react-hot-toast";
import QRCode from "qrcode";

interface ReconSurveyFormProps {
  initialTemplate: ParsedSurveyTemplate;
  templateId?: string;
  allTemplates?: any[];
  clusters?: ReconClusterItem[];
  onOpenImportModal?: () => void;
}

export default function ReconSurveyForm({
  initialTemplate,
  templateId,
  allTemplates = [],
  clusters = [],
  onOpenImportModal,
}: ReconSurveyFormProps) {
  const router = useRouter();

  // Mode state: Express (6 core high-impact questions) vs Deep (full audit)
  const [auditMode, setAuditMode] = useState<"EXPRESS" | "DEEP">("DEEP");

  // Basic Business Info (Card 0)
  const [businessName, setBusinessName] = useState("");
  const [cluster, setCluster] = useState(clusters[0]?.name || "General Area");
  const [customCluster, setCustomCluster] = useState("");
  const [isCustomCluster, setIsCustomCluster] = useState(false);
  const [businessArea, setBusinessArea] = useState("");
  const [address, setAddress] = useState("");
  const [managerName, setManagerName] = useState("");
  const [contactWhatsapp, setContactWhatsapp] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  const [isCapturingGeo, setIsCapturingGeo] = useState(false);
  const [storefrontPhoto, setStorefrontPhoto] = useState<string | undefined>();

  // Survey Answers state: questionId -> value
  const [answers, setAnswers] = useState<Record<string, any>>({
    deliverySplit: 75, // Default 75% aggregator split
  });
  const [otherDetails, setOtherDetails] = useState<Record<string, string>>({});

  // Internal Qualification & Wishlist (Card Final)
  const [managerWishlist, setManagerWishlist] = useState("");
  const [surveyorNotes, setSurveyorNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Progressive submission loader & PDF generation state
  const pdfTemplateRef = useRef<HTMLDivElement>(null);
  const [submissionProgress, setSubmissionProgress] = useState<{
    percent: number;
    title: string;
    description: string;
  } | null>(null);
  const [liveReconForPdf, setLiveReconForPdf] = useState<any>(null);
  const [liveAiDiagForPdf, setLiveAiDiagForPdf] = useState<any>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");

  useEffect(() => {
    QRCode.toDataURL("https://mindzed.tech", { width: 120, margin: 1 })
      .then(setQrCodeUrl)
      .catch(() => {});
  }, []);

  // Active Swipe Card Index
  const [currentCardIndex, setCurrentCardIndex] = useState(0);

  // 1. Dynamic Section Filtering based on Audit Mode
  const activeSections = useMemo(() => {
    return initialTemplate.sections.map((section) => {
      if (auditMode === "EXPRESS") {
        return {
          ...section,
          questions: section.questions.filter((q) => q.isExpress || q.order <= 6),
        };
      }
      return section;
    }).filter((section) => section.questions.length > 0);
  }, [initialTemplate, auditMode]);

  // Total cards = Card 0 (Business Info) + Section Cards (1..N) + Card Final (Review & Dispatch)
  const totalCards = 1 + activeSections.length + 1;

  // 2. Real-time Calculation Engine
  const calculation = useMemo(() => {
    return calculateReconScores(answers, initialTemplate);
  }, [answers, initialTemplate]);

  // Handle Answer Changes
  const handleAnswerSelect = (questionId: string, optionLabel: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionLabel,
    }));
  };

  const handlePercentageChange = (value: number) => {
    setAnswers((prev) => ({
      ...prev,
      deliverySplit: value,
      "q-8": value, // Synced to delivery split question
    }));
  };

  // 1-Tap Geolocation Capture
  const handleCaptureGPS = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported on this device");
      return;
    }

    setIsCapturingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setIsCapturingGeo(false);
        toast.success(`GPS coordinates captured! (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      (err) => {
        setIsCapturingGeo(false);
        toast.error(`GPS Error: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Navigation handlers
  const handleNext = () => {
    if (currentCardIndex === 0 && !businessName.trim()) {
      toast.error("Please enter the Café / Business Name to continue.");
      return;
    }
    if (currentCardIndex < totalCards - 1) {
      setCurrentCardIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrev = () => {
    if (currentCardIndex > 0) {
      setCurrentCardIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Final Submission Handler with Live Percentage Loader & PDF Attachment
  const handleSubmitAudit = async () => {
    if (!businessName.trim()) {
      toast.error("Café Name is required");
      setCurrentCardIndex(0);
      return;
    }

    if (!contactWhatsapp.trim()) {
      toast.error("Please provide Manager's Contact / WhatsApp number for scorecard dispatch");
      setCurrentCardIndex(0);
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmissionProgress({
        percent: 15,
        title: "Ingesting Telemetry Data",
        description: "Registering establishment parameters in MindZed CRM & calculating baseline metrics...",
      });

      const res = await submitFieldRecon({
        templateId,
        businessName: businessName.trim(),
        businessArea: businessArea.trim(),
        cluster: isCustomCluster && customCluster.trim() ? customCluster.trim() : cluster,
        address: address.trim() || businessArea.trim() || undefined,
        managerName: managerName.trim(),
        contactPhone: contactWhatsapp.trim(),
        contactWhatsapp: contactWhatsapp.trim(),
        contactEmail: contactEmail.trim() || undefined,
        industry: "CAFE_RESTAURANT",
        latitude,
        longitude,
        storefrontPhoto,
        auditMode,
        answers,
        managerWishlist,
        surveyorNotes,
        followUpDate: followUpDate || undefined,
      });

      if (!res.success || !res.reconId) {
        throw new Error((res as any)?.error || "Failed to submit audit");
      }

      setSubmissionProgress({
        percent: 45,
        title: "Executing Gemini AI Diagnostic Engine",
        description: "Analyzing operational friction, margin bleed & diner retention bottlenecks...",
      });

      // 1. Generate / fetch clinical AI Diagnostic
      let aiDiag = null;
      try {
        aiDiag = await getOrGenerateReconAiDiagnostic(res.reconId);
      } catch (e: any) {
        console.warn("[Recon-Survey] AI Diagnostic generation warning:", e);
      }

      setSubmissionProgress({
        percent: 70,
        title: "Compiling Pageless Executive Audit Brief",
        description: "Rendering high-resolution continuous document with verified seal & QR telemetry...",
      });

      // Populate live state for offscreen PDF generation
      const mockRecon = {
        id: res.reconId,
        businessName: businessName.trim(),
        businessArea: businessArea.trim(),
        cluster: isCustomCluster && customCluster.trim() ? customCluster.trim() : cluster,
        address: address.trim() || businessArea.trim() || undefined,
        managerName: managerName.trim(),
        managerWishlist,
        latitude,
        longitude,
        createdAt: new Date().toISOString(),
        conductedBy: { name: "MindZed Field Specialist" },
        techReadinessScore: calculation.techReadinessScore,
        recommendedServices: calculation.recommendedServices,
      };

      setLiveReconForPdf(mockRecon);
      setLiveAiDiagForPdf(aiDiag);

      // Wait a tick for React to render offscreen template
      await new Promise((r) => setTimeout(r, 450));

      let pdfBase64: string | undefined = undefined;
      if (pdfTemplateRef.current) {
        try {
          const html2canvas = (await import("html2canvas-pro")).default;
          const { jsPDF } = await import("jspdf");

          const canvas = await html2canvas(pdfTemplateRef.current, {
            scale: 1.5,
            useCORS: true,
            backgroundColor: "#0c0c0e",
            logging: false,
          });

          const widthMm = 210;
          const heightMm = (canvas.height * widthMm) / canvas.width;
          const pdf = new jsPDF({
            unit: "mm",
            format: [widthMm, heightMm],
            orientation: "portrait",
          });

          const imgData = canvas.toDataURL("image/jpeg", 0.85);
          pdf.addImage(imgData, "JPEG", 0, 0, widthMm, heightMm, undefined, "FAST");
          pdfBase64 = pdf.output("datauristring");

          if (pdfBase64) {
            saveReconPdf(res.reconId, pdfBase64).catch(() => {});
          }
        } catch (pdfErr: any) {
          console.warn("[Recon-Survey] PDF canvas generation error:", pdfErr);
        }
      }

      setSubmissionProgress({
        percent: 90,
        title: "Dispatching Executive Transmissions",
        description: "Transmitting WhatsApp audit & emailing summary with attached PDF...",
      });

      // 2. Dispatch directly via MindZed built-in WhatsApp Manager with attached PDF
      try {
        const waRes = await sendReconWhatsAppDirect(res.reconId, pdfBase64);
        if (waRes.success) {
          toast.success("📲 Audit & PDF dispatched via MindZed WhatsApp Bot!", { duration: 4000 });
        } else if (waRes.fallbackUrl) {
          window.open(waRes.fallbackUrl, "_blank");
        }
      } catch (e: any) {
        console.warn("[Recon-Survey] Direct WhatsApp send error:", e);
      }

      // 3. Dispatch Email if email was provided with attached PDF
      if (contactEmail.trim()) {
        try {
          const emailRes = await sendReconEmail(res.reconId, contactEmail.trim(), undefined, pdfBase64);
          if (emailRes.success) {
            toast.success(`📧 Executive report & PDF emailed to ${contactEmail.trim()}!`, { duration: 4000 });
          }
        } catch (e: any) {
          console.warn("[Recon-Survey] Direct email send error:", e);
        }
      }

      setSubmissionProgress({
        percent: 100,
        title: "Analysis Finalized",
        description: "Redirecting to your interactive operations dashboard...",
      });

      await new Promise((r) => setTimeout(r, 600));
      router.push(`/dashboard/recon/${res.reconId}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to submit audit");
      setIsSubmitting(false);
      setSubmissionProgress(null);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 pb-28 pt-2">
      {/* 1. TOP HEADER & MODE CONTROLS */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-red-500 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20">
              Field Recon v1.0
            </span>
            <h1 className="text-xl font-black text-white uppercase tracking-tight mt-1">
              {initialTemplate.title || "Café Audit"}
            </h1>
          </div>

          {/* Mode Switcher */}
          <div className="flex rounded-xl bg-black/50 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setAuditMode("EXPRESS")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                auditMode === "EXPRESS"
                  ? "bg-red-500 text-white shadow-md shadow-red-500/30"
                  : "text-white/40 hover:text-white"
              }`}
            >
              ⚡ Express (90s)
            </button>
            <button
              type="button"
              onClick={() => setAuditMode("DEEP")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                auditMode === "DEEP"
                  ? "bg-red-500 text-white shadow-md shadow-red-500/30"
                  : "text-white/40 hover:text-white"
              }`}
            >
              🔬 Deep (3m)
            </button>
          </div>
        </div>

        {/* Template Quick Switch & AI Import Button */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider shrink-0">
            Industry:
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white font-bold shrink-0">
            ☕ Café / F&B
          </span>
          {onOpenImportModal && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold hover:bg-emerald-500/20 transition-all shrink-0 flex items-center gap-1.5"
            >
              <span>➕ Import AI Form (.md)</span>
            </button>
          )}
        </div>

        {/* Progress Bar & Card Step Indicator */}
        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-red-500"
            animate={{ width: `${((currentCardIndex + 1) / totalCards) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <div className="flex justify-between items-center text-[10px] font-bold text-white/40 uppercase tracking-widest">
          <span>Card {currentCardIndex + 1} of {totalCards}</span>
          <span>{currentCardIndex === 0 ? "Outlet Info" : currentCardIndex === totalCards - 1 ? "Dispatch" : `Section ${currentCardIndex}`}</span>
        </div>
      </div>

      {/* 2. SWIPEABLE CARD VIEW (FRAMER MOTION) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentCardIndex}
          initial={{ opacity: 0, x: 25 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -25 }}
          transition={{ duration: 0.22, ease: "easeInOut" }}
          className="bg-zGrey-1 border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden"
        >
          {/* CARD 0: BUSINESS PROFILE & GEOLOCATION */}
          {currentCardIndex === 0 && (
            <div className="space-y-4">
              <div className="border-b border-white/10 pb-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                  Step 1 • Target Profile
                </span>
                <h2 className="text-lg font-black text-white uppercase tracking-wide">
                  Outlet & Manager Info
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Café / Restaurant Name *
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. The Roasted Bean"
                  className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-white/10 text-white font-bold text-sm focus:border-red-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                      Cluster / Area *
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCustomCluster(!isCustomCluster)}
                      className="text-[10px] text-red-400 hover:text-red-300 font-bold"
                    >
                      {isCustomCluster ? "← Choose existing" : "+ Type custom"}
                    </button>
                  </div>
                  {isCustomCluster ? (
                    <input
                      type="text"
                      value={customCluster}
                      onChange={(e) => setCustomCluster(e.target.value)}
                      placeholder="e.g. Park Circus, Sector 5..."
                      className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-white/10 text-white font-bold text-xs focus:border-red-500 focus:outline-none"
                      required
                    />
                  ) : (
                    <select
                      value={cluster}
                      onChange={(e) => setCluster(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-white/10 text-white font-bold text-xs focus:border-red-500 focus:outline-none cursor-pointer"
                    >
                      {clusters.length > 0 ? (
                        clusters.map((c) => (
                          <option key={c.id} value={c.name} className="bg-zGrey-1">
                            📍 {c.name}
                          </option>
                        ))
                      ) : (
                        <option value="General Area" className="bg-zGrey-1">
                          📍 General Area
                        </option>
                      )}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                    Street / Landmark
                  </label>
                  <input
                    type="text"
                    value={businessArea}
                    onChange={(e) => setBusinessArea(e.target.value)}
                    placeholder="e.g. Opp. Peter Cat"
                    className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-white/10 text-white text-xs focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Full Address */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Full Outlet Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 18A Park Street, Ground Floor, Kolkata 700016"
                  className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-white/10 text-white text-xs focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                    Manager / Decision Maker Name
                  </label>
                  <input
                    type="text"
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    placeholder="e.g. Rahul Sen"
                    className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-white/10 text-white text-xs focus:border-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-1.5 flex items-center justify-between">
                    <span>WhatsApp Number (Bot Dispatch) *</span>
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-md font-mono">Direct Send</span>
                  </label>
                  <input
                    type="tel"
                    value={contactWhatsapp}
                    onChange={(e) => setContactWhatsapp(e.target.value)}
                    placeholder="e.g. 9830012345"
                    className="w-full px-4 py-3.5 rounded-2xl bg-black/40 border border-emerald-500/40 text-white font-mono font-bold text-xs focus:border-emerald-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Business / Manager Email */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-400 mb-1.5 flex items-center justify-between">
                  <span>Business / Manager Email</span>
                  <span className="text-[10px] text-white/40 font-normal">Optional • For Executive Report</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs">📧</span>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="e.g. manager@cafe.com (receives formal audit report)"
                    className="w-full pl-9 pr-4 py-3.5 rounded-2xl bg-black/40 border border-blue-500/30 text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* GPS Auto-Capture Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleCaptureGPS}
                  disabled={isCapturingGeo}
                  className="w-full py-3 px-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <span>📍</span>
                  <span>
                    {latitude && longitude
                      ? `GPS Captured: (${latitude.toFixed(3)}, ${longitude.toFixed(3)}) ✓`
                      : isCapturingGeo
                      ? "Acquiring Satellites..."
                      : "Auto-Tag Exact GPS Location"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* CARDS 1 to N: SECTION SURVEY QUESTIONS */}
          {currentCardIndex > 0 && currentCardIndex <= activeSections.length && (
            <div className="space-y-6">
              {(() => {
                const section = activeSections[currentCardIndex - 1];
                return (
                  <>
                    <div className="border-b border-white/10 pb-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-red-500">
                          {section.subtitle || `SEC ${currentCardIndex}`}
                        </span>
                        <span className="text-base">{section.icon || "📋"}</span>
                      </div>
                      <h2 className="text-lg font-black text-white uppercase tracking-wide mt-0.5">
                        {section.title}
                      </h2>
                    </div>

                    <div className="space-y-6">
                      {section.questions.map((question: SurveyQuestion, qIdx: number) => {
                        const selectedVal = answers[question.id];

                        return (
                          <div key={question.id} className="space-y-2.5">
                            <label className="block text-xs font-black uppercase tracking-wide text-white leading-snug">
                              <span className="text-red-500 mr-1.5">{qIdx + 1}.</span>
                              {question.label}
                            </label>

                            {/* PERCENTAGE SPLIT QUESTION */}
                            {question.type === "PERCENTAGE_SPLIT" ? (
                              <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
                                <div className="flex justify-between items-center text-xs font-bold">
                                  <span className="text-red-400">
                                    Swiggy / Zomato: {answers.deliverySplit || 75}%
                                  </span>
                                  <span className="text-emerald-400">
                                    Direct: {100 - (answers.deliverySplit || 75)}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min="0"
                                  max="100"
                                  step="5"
                                  value={answers.deliverySplit || 75}
                                  onChange={(e) => handlePercentageChange(Number(e.target.value))}
                                  className="w-full accent-red-500 cursor-pointer h-2 bg-white/10 rounded-lg"
                                />
                                <div className="flex justify-between text-[10px] text-white/40 uppercase font-mono">
                                  <span>0% Aggregator</span>
                                  <span>50/50</span>
                                  <span>100% Aggregator</span>
                                </div>
                              </div>
                            ) : question.type === "TEXTAREA" ? (
                              <textarea
                                rows={3}
                                value={answers[question.id] || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  handleAnswerSelect(question.id, val);
                                  if (
                                    question.label.toLowerCase().includes("wishlist") ||
                                    question.label.toLowerCase().includes("headache") ||
                                    question.order >= 12
                                  ) {
                                    setManagerWishlist(val);
                                  }
                                }}
                                placeholder={question.placeholder || "Enter manager's feedback / response..."}
                                className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-white text-xs focus:border-red-500 focus:outline-none resize-none"
                              />
                            ) : (
                              /* SINGLE CHOICE OPTION PILLS */
                              <div className="grid grid-cols-1 gap-2">
                                {question.options.map((opt) => {
                                  const isOther =
                                    opt.label.toLowerCase().includes("other") ||
                                    opt.label.includes("___");
                                  const isSelected =
                                    selectedVal === opt.label ||
                                    (isOther &&
                                      typeof selectedVal === "string" &&
                                      selectedVal.startsWith("Other:"));

                                  return (
                                    <div key={opt.id} className="space-y-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const currentOther = otherDetails[question.id];
                                          if (isOther && currentOther?.trim()) {
                                            handleAnswerSelect(
                                              question.id,
                                              `Other: ${currentOther.trim()}`
                                            );
                                          } else {
                                            handleAnswerSelect(question.id, opt.label);
                                          }
                                        }}
                                        className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-between min-h-[48px] ${
                                          isSelected
                                            ? "bg-red-500/15 border-2 border-red-500 text-white shadow-md shadow-red-500/10"
                                            : "bg-black/30 border border-white/10 text-white/70 hover:bg-white/5 hover:border-white/20"
                                        }`}
                                      >
                                        <span>{opt.label}</span>
                                        <span
                                          className={`h-4 w-4 rounded-full border flex items-center justify-center text-[10px] shrink-0 ml-2 ${
                                            isSelected
                                              ? "border-red-500 bg-red-500 text-white"
                                              : "border-white/20"
                                          }`}
                                        >
                                          {isSelected ? "✓" : ""}
                                        </span>
                                      </button>

                                      {/* Specify text box for Other / Others */}
                                      {isSelected && isOther && (
                                        <div className="pl-3 pr-1 animate-in fade-in slide-in-from-top-1 duration-150">
                                          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-black/60 border border-red-500/40 shadow-inner">
                                            <span className="text-red-400 text-xs">✏️</span>
                                            <input
                                              type="text"
                                              value={
                                                otherDetails[question.id] !== undefined
                                                  ? otherDetails[question.id]
                                                  : typeof selectedVal === "string" &&
                                                    selectedVal.startsWith("Other: ")
                                                  ? selectedVal.replace(/^Other:\s*/, "")
                                                  : ""
                                              }
                                              onChange={(e) => {
                                                const text = e.target.value;
                                                setOtherDetails((prev) => ({
                                                  ...prev,
                                                  [question.id]: text,
                                                }));
                                                handleAnswerSelect(
                                                  question.id,
                                                  text.trim()
                                                    ? `Other: ${text.trim()}`
                                                    : opt.label
                                                );
                                              }}
                                              placeholder="Please specify what (e.g. software name, custom method)..."
                                              className="flex-1 bg-transparent text-white text-xs placeholder:text-white/30 focus:outline-none"
                                              autoFocus
                                            />
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* CARD FINAL: SUMMARY, QUALIFICATION & DISPATCH */}
          {currentCardIndex === totalCards - 1 && (
            <div className="space-y-5">
              <div className="border-b border-white/10 pb-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                  Final Step • Ready to Dispatch
                </span>
                <h2 className="text-lg font-black text-white uppercase tracking-wide">
                  Audit Qualification & Pitch
                </h2>
              </div>

              {/* Dynamic Scorecard Preview */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-black/60 to-zGrey-2 border border-white/15 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-black text-white">{businessName || "Café Audit"}</h3>
                    <p className="text-[10px] text-white/50">{cluster}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-white/40 uppercase block">Tech Score</span>
                    <span className={`text-xl font-black ${calculation.techReadinessScore < 50 ? "text-red-400" : "text-amber-400"}`}>
                      {calculation.techReadinessScore}/100
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-white/50 block">
                    Key Bottlenecks Diagnosed ({calculation.flaggedBottlenecks?.length || 0})
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {(calculation.flaggedBottlenecks || []).map((b, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-center gap-2"
                      >
                        <span className="text-red-400">⚠️</span>
                        <span>{b}</span>
                      </div>
                    ))}
                    {(!calculation.flaggedBottlenecks || calculation.flaggedBottlenecks.length === 0) && (
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white/50">
                        No critical bottlenecks flagged.
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-[11px] text-white/70 space-y-1 pt-1">
                  <p className="font-bold text-white">🎯 Primary Hook to Pitch:</p>
                  <p className="text-emerald-400 font-semibold">• {calculation.primaryHook}</p>
                </div>
              </div>

              {/* Follow-up Demo Date */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Follow-up Demo Date (Optional)
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-white text-xs focus:border-red-500 focus:outline-none cursor-pointer"
                />
              </div>

              {/* Surveyor Internal Notes */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Surveyor Qualification Notes
                </label>
                <textarea
                  rows={2}
                  value={surveyorNotes}
                  onChange={(e) => setSurveyorNotes(e.target.value)}
                  placeholder="Manager seemed very interested in cutting Swiggy commissions..."
                  className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-white text-xs focus:border-red-500 focus:outline-none resize-none"
                />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* 3. PERSISTENT STICKY BOTTOM HUD & CONTROLS */}
      <div className="fixed bottom-0 left-0 right-0 z-40 p-4 bg-black/85 backdrop-blur-xl border-t border-white/10 print:hidden">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          {/* Live Mini-Score Widget */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-white/40 uppercase">Readiness</span>
              <span className="text-sm font-black text-white font-mono">
                {calculation.techReadinessScore}/100
              </span>
            </div>
            <div className="h-6 w-[1px] bg-white/10" />
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-white/40 uppercase">Friction Points</span>
              <span className="text-sm font-black text-amber-400 font-mono">
                {calculation.flaggedBottlenecks?.length || 0} Flagged
              </span>
            </div>
          </div>

          {/* Action Navigation Buttons */}
          <div className="flex items-center gap-2">
            {currentCardIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3.5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all"
              >
                Back
              </button>
            )}

            {currentCardIndex < totalCards - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-red-500/20"
              >
                Next →
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitAudit}
                disabled={isSubmitting}
                className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-1.5"
              >
                <span>{isSubmitting ? "Dispatching..." : "Submit & Dispatch 🚀"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hidden container for rendering the pageless PDF before dispatch */}
      {liveReconForPdf && (
        <div className="fixed -left-[9999px] top-0 pointer-events-none opacity-0">
          <div ref={pdfTemplateRef}>
            <MindZedAuditPdfDocument
              recon={liveReconForPdf}
              calculation={calculation}
              aiDiagnostic={liveAiDiagForPdf}
              qrCodeUrl={qrCodeUrl}
            />
          </div>
        </div>
      )}

      {/* 🚀 HIGH-TECH PROGRESSIVE SUBMISSION LOADER MODAL */}
      <AnimatePresence>
        {submissionProgress && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-[#111114] border border-white/15 rounded-3xl p-6 shadow-2xl space-y-6 text-center relative overflow-hidden"
            >
              {/* Ambient Red/Amber Glow */}
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-red-500/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />

              {/* Circular SVG Percentage Dial */}
              <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r="46"
                    className="stroke-white/10"
                    strokeWidth="7"
                    fill="transparent"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r="46"
                    className="stroke-red-500 transition-all duration-500 ease-out"
                    strokeWidth="7"
                    strokeDasharray={2 * Math.PI * 46}
                    strokeDashoffset={2 * Math.PI * 46 * (1 - submissionProgress.percent / 100)}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-2xl font-black font-mono text-white tracking-tight">
                    {submissionProgress.percent}%
                  </span>
                  <span className="text-[8.5px] font-black uppercase tracking-widest text-red-400">
                    Syncing
                  </span>
                </div>
              </div>

              {/* Stage Title and Detail */}
              <div className="space-y-1.5 relative z-10">
                <span className="text-[9px] font-black uppercase tracking-widest text-red-400 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20 inline-block">
                  MindZed Operations Intelligence
                </span>
                <h3 className="text-lg font-black text-white uppercase tracking-tight">
                  {submissionProgress.title}
                </h3>
                <p className="text-xs text-white/60 leading-relaxed max-w-sm mx-auto">
                  {submissionProgress.description}
                </p>
              </div>

              {/* Linear Progress Bar */}
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden relative">
                <div
                  className="bg-gradient-to-r from-red-600 via-red-500 to-amber-400 h-full transition-all duration-500 ease-out rounded-full shadow-lg shadow-red-500/50"
                  style={{ width: `${submissionProgress.percent}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-[10px] font-mono text-white/40 pt-1">
                <span>Telemetry Ingestion</span>
                <span>Gemini 3.8 AI</span>
                <span>Dispatched</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
