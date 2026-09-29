// src/app/dashboard/recon/components/MindZedAuditPdfDocument.tsx
"use client";

import { ReconAiDiagnostic } from "@/lib/recon/types";

interface MindZedAuditPdfDocumentProps {
  recon: any;
  calculation: any;
  aiDiagnostic?: ReconAiDiagnostic | null;
  qrCodeUrl?: string;
}

export default function MindZedAuditPdfDocument({
  recon,
  calculation,
  aiDiagnostic: propAiDiagnostic,
  qrCodeUrl,
}: MindZedAuditPdfDocumentProps) {
  // Extract or fallback to surveyJson.aiDiagnostic
  let aiDiagnostic = propAiDiagnostic;
  if (!aiDiagnostic && recon.surveyJson) {
    try {
      const parsed = JSON.parse(recon.surveyJson);
      aiDiagnostic = parsed.aiDiagnostic || null;
    } catch {}
  }

  const score = calculation?.techReadinessScore ?? recon.techReadinessScore ?? 45;
  const isHighFriction = score < 50;

  // Fallback friction pillars if AI is not yet generated
  const frictionPillars = aiDiagnostic?.frictionPillars || [
    {
      title: "Severe Margin Bleed & Aggregator Dependency",
      severity: "CRITICAL" as const,
      impact: "Up to 25-30%+ margin surrendered on third-party orders with zero customer retention.",
      diagnosis:
        "Relying heavily on delivery aggregators without a direct digital ordering channel forces the outlet to subsidize third-party platforms. Every order pays a steep commission while the aggregator retains total ownership of the diner relationship.",
    },
    {
      title: "Complete Customer Lifecycle Leakage",
      severity: "CRITICAL" as const,
      impact: "100% walk-in diner attrition with zero direct re-engagement capability.",
      diagnosis:
        "Failing to capture diner contact details during checkout transforms every transaction into a dead end. Without automated re-engagement or milestone invitations, the outlet remains dependent on unpredictable random footfall.",
    },
    {
      title: "Analogue Floor Latency & Table Turnover Choke Point",
      severity: "HIGH" as const,
      impact: "Estimated 12-16 minutes lost per table cycle during peak revenue windows.",
      diagnosis:
        "Handwritten paper KOTs and manual payment splitting create an operational drag between floor staff and kitchen. This bottleneck caps maximum weekend seating capacity when throughput velocity is most profitable.",
    },
  ];

  const exposure = aiDiagnostic?.exposureMatrix || {
    marginLeakage: "Severe (25-30%+ commission on delivery volume)",
    customerDataLoss: "100% customer attrition with zero digital retention",
    turnaroundDelay: "12-16 min latency per table cycle",
    reputationRisk: "Unprotected public review buffer against negative sentiment",
  };

  const executiveDiagnosis =
    aiDiagnostic?.executiveDiagnosis ||
    `${recon.businessName} operates with strong culinary fundamentals but experiences structural margin erosion through high aggregator dependency, manual floor latency, and zero direct diner retention. This setup forces the business to continuously re-acquire customers at peak cost.`;

  const strategicTakeaway =
    aiDiagnostic?.strategicTakeaway ||
    `To halt ongoing profit erosion and relieve management burnout, ${recon.businessName} requires a structured workflow intervention to eliminate manual floor bottlenecks, reclaim third-party commission bleed, and establish direct diner relationship ownership.`;

  return (
    <div
      id="mindzed-audit-pdf-root"
      className="w-[794px] min-h-[1050px] h-auto bg-[#0c0c0e] text-white px-8 py-8 font-sans relative flex flex-col justify-between select-none box-border"
      style={{
        backgroundImage: "radial-gradient(circle at 10% 10%, rgba(237, 28, 36, 0.08) 0%, transparent 60%)",
      }}
    >
      {/* 1. TOP HEADER & BRAND BAR */}
      <div>
        <div className="flex justify-between items-start pb-4 border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <img
              src="/logos/MindZedLogo.png"
              alt="MindZed Technologies"
              className="h-10 w-auto object-contain"
            />
            <div className="border-l border-white/10 pl-3">
              <span className="text-[10px] text-white/50 tracking-wider uppercase font-semibold block">
                Enterprise Operations Intelligence
              </span>
              <span className="text-[9px] text-red-400 font-mono tracking-widest uppercase">
                Field Diagnostic Suite
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase bg-red-500/15 border border-red-500/40 text-red-400">
              CONFIDENTIAL OPERATIONAL AUDIT
            </span>
            <p className="text-[10px] font-mono text-white/50 mt-1">
              REF #{recon.id.slice(-8).toUpperCase()} • {new Date(recon.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </p>
          </div>
        </div>

        {/* 2. TARGET OUTLET HERO */}
        <div className="mt-4 p-4.5 rounded-2xl bg-[#141417] border border-white/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 h-32 w-32 bg-red-500/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex justify-between items-start gap-4">
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 inline-block mb-1.5">
                Verified Outlet Diagnostic
              </span>
              <h1 className="text-2xl font-black text-white uppercase tracking-tight">
                {recon.businessName}
              </h1>
              <p className="text-xs text-white/70 mt-1 flex flex-wrap items-center gap-2 font-medium">
                <span>📍 {recon.cluster || "Kolkata Hub"}</span>
                {recon.businessArea && <span>• {recon.businessArea}</span>}
                {recon.managerName && <span>• Decision Maker: <strong>{recon.managerName}</strong></span>}
              </p>
              {recon.address && (
                <p className="text-[11px] text-white/50 mt-1">
                  Address: {recon.address}
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              <span className="text-[9px] text-white/40 uppercase tracking-widest block font-bold">
                Auditor In-Field
              </span>
              <span className="text-xs font-bold text-white/90">
                {recon.conductedBy?.name || "MindZed Field Specialist"}
              </span>
              {recon.latitude && recon.longitude && (
                <span className="text-[9px] font-mono text-emerald-400 block mt-0.5">
                  GPS: ({recon.latitude.toFixed(4)}, {recon.longitude.toFixed(4)}) ✓
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3. CLINICAL OPERATIONAL DIAGNOSIS & HEALTH INDEX */}
        <div className="grid grid-cols-12 gap-4 mt-4">
          {/* Health Index Dial */}
          <div className="col-span-4 p-4 rounded-2xl bg-[#141417] border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-white/50">
                  Operational Health Index
                </span>
                <span
                  className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                    isHighFriction
                      ? "bg-red-500/20 text-red-400 border-red-500/30"
                      : "bg-amber-400/20 text-amber-300 border-amber-400/30"
                  }`}
                >
                  {isHighFriction ? "High Friction" : "Moderate Risk"}
                </span>
              </div>

              <div className="flex items-baseline gap-2 my-1">
                <span className={`text-4xl font-black font-mono tracking-tight ${isHighFriction ? "text-red-500" : "text-amber-400"}`}>
                  {score}
                </span>
                <span className="text-sm font-bold text-white/30">/ 100</span>
              </div>

              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden my-2">
                <div
                  className={`h-full ${isHighFriction ? "bg-red-500" : "bg-amber-400"}`}
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>

            <p className="text-[9px] text-white/50 leading-relaxed pt-2 border-t border-white/5">
              Direct diagnosis of POS friction, aggregator commission dependency, and diner re-engagement leakage.
            </p>
          </div>

          {/* Clinical Assessment Box */}
          <div className="col-span-8 p-4 rounded-2xl bg-[#141417] border border-white/10 flex flex-col justify-between">
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-red-400 block mb-1.5 flex items-center gap-1.5">
                <span>⚡</span>
                <span>Executive Diagnostic Assessment</span>
              </span>
              <p className="text-xs text-white/90 leading-relaxed font-medium">
                {executiveDiagnosis}
              </p>
            </div>

            {recon.managerWishlist && (
              <div className="mt-2.5 p-2 rounded-xl bg-black/40 border border-white/10 text-[10px] text-white/70 italic flex items-center gap-2">
                <span className="text-red-400 font-bold not-italic shrink-0">Manager Priority:</span>
                <span>&ldquo;{recon.managerWishlist}&rdquo;</span>
              </div>
            )}
          </div>
        </div>

        {/* 4. QUANTIFIED OPERATIONAL EXPOSURE MATRIX */}
        <div className="mt-4">
          <span className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-2">
            Diagnosed Exposure Matrix
          </span>
          <div className="grid grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <span className="text-[8px] font-black uppercase tracking-wider text-red-400 block mb-0.5">
                Margin Bleed
              </span>
              <p className="text-[11px] font-bold text-white leading-tight">
                {exposure.marginLeakage}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <span className="text-[8px] font-black uppercase tracking-wider text-red-400 block mb-0.5">
                Diner Data Loss
              </span>
              <p className="text-[11px] font-bold text-white leading-tight">
                {exposure.customerDataLoss}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <span className="text-[8px] font-black uppercase tracking-wider text-amber-300 block mb-0.5">
                Turnaround Delay
              </span>
              <p className="text-[11px] font-bold text-white leading-tight">
                {exposure.turnaroundDelay}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <span className="text-[8px] font-black uppercase tracking-wider text-amber-300 block mb-0.5">
                Reputation Buffer
              </span>
              <p className="text-[11px] font-bold text-white leading-tight">
                {exposure.reputationRisk}
              </p>
            </div>
          </div>
        </div>

        {/* 5. IDENTIFIED OPERATIONAL FRICTION & REVENUE LEAKS (3 PILLARS) */}
        <div className="mt-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-red-400 mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span>⚠️</span>
              <span>Identified Operational Friction & Profit Leaks</span>
            </span>
            <span className="text-[9px] font-mono text-white/40 lowercase">
              diagnostic findings ({frictionPillars.length})
            </span>
          </h3>
          <div className="space-y-2">
            {frictionPillars.slice(0, 3).map((pillar, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-[#141417] border border-white/10 space-y-1.5"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-5 w-5 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
                      0{idx + 1}
                    </span>
                    <h4 className="text-xs font-black uppercase tracking-wide text-white">
                      {pillar.title}
                    </h4>
                  </div>
                  <span
                    className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full shrink-0 border ${
                      pillar.severity === "CRITICAL"
                        ? "bg-red-500/20 text-red-400 border-red-500/30"
                        : "bg-amber-400/20 text-amber-300 border-amber-400/30"
                    }`}
                  >
                    {pillar.severity}
                  </span>
                </div>

                <div className="text-[11px] font-bold text-red-200/90 pl-7">
                  Impact: {pillar.impact}
                </div>

                <p className="text-[10px] text-white/70 leading-relaxed pl-7">
                  {pillar.diagnosis}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 6. STRATEGIC AUDIT TAKEAWAY & ADVISORY NOTE (NO SOFTWARE PITCH) */}
        <div className="mt-4 p-3.5 rounded-xl bg-gradient-to-r from-red-500/10 via-white/5 to-transparent border border-red-500/25">
          <div className="flex items-start gap-2.5">
            <span className="text-red-400 text-sm mt-0.5">📌</span>
            <div>
              <span className="text-[9px] font-black uppercase tracking-wider text-red-400 block mb-0.5">
                Strategic Diagnostic Finding & Advisory Next Step
              </span>
              <p className="text-[11px] text-white/80 leading-relaxed font-medium">
                {strategicTakeaway}
              </p>
              <p className="text-[9px] text-white/40 mt-1 italic">
                * Private operational workflow consultation available through MindZed Solutions Architecture team.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 7. CORPORATE FOOTER WITH VERIFIED AUDIT STAMP, OFFICIAL CONTACT & BACKLINK */}
      <div className="mt-6 pt-4 border-t border-white/10 flex justify-between items-center gap-4">
        {/* Left: Official Company Details */}
        <div className="space-y-1 max-w-[420px]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500"></span>
            <span className="text-xs font-black uppercase tracking-wider text-white">
              MindZed Technologies
            </span>
          </div>
          <p className="text-[9px] text-white/60 leading-tight">
            HQ: 35 Hara Chand Mukherjee Lane, Howrah 711101, West Bengal, India
          </p>
          <p className="text-[9px] text-white/60 leading-tight">
            WhatsApp & Phone: <strong className="text-white">+91 62905 09865</strong> • Email: <strong className="text-white">hello@mindzed.tech</strong>
          </p>
          <p className="text-[9px] font-mono text-red-400 pt-0.5">
            Official Backlink:{" "}
            <a href="https://mindzed.tech" className="underline text-red-400">
              https://mindzed.tech
            </a>
          </p>
        </div>

        {/* Center: Official Verified Circular Stamp Seal */}
        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/logos/mindzedStampCircular.png"
            alt="MindZed Verified Stamp"
            className="w-15 h-15 object-contain opacity-95"
          />
        </div>

        {/* Right: QR Code link to MindZed Website */}
        <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/10 shrink-0">
          <div className="text-right">
            <span className="text-[8px] font-bold uppercase tracking-wider text-white/40 block">
              Scan to Verify
            </span>
            <span className="text-[9px] font-mono font-bold text-white">
              mindzed.tech
            </span>
          </div>
          {qrCodeUrl ? (
            <img src={qrCodeUrl} alt="MindZed QR Code" className="w-12 h-12 rounded bg-white p-0.5 shrink-0" />
          ) : (
            <div className="w-12 h-12 rounded bg-white text-black text-[8px] font-bold flex items-center justify-center p-1 text-center shrink-0">
              QR CODE
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
