// src/app/dashboard/recon/components/MindZedAuditPdfDocument.tsx
"use client";

interface MindZedAuditPdfDocumentProps {
  recon: any;
  calculation: any;
  qrCodeUrl?: string;
}

export default function MindZedAuditPdfDocument({
  recon,
  calculation,
  qrCodeUrl,
}: MindZedAuditPdfDocumentProps) {
  const score = calculation.techReadinessScore ?? recon.techReadinessScore ?? 50;
  const isHighFriction = score < 50;
  const bottlenecks: string[] = calculation.flaggedBottlenecks || [];
  const recommendedServices: string[] =
    calculation.recommendedServices ||
    recon.recommendedServices || [
      "Direct Dine & Takeaway Web Engine (Zero Commission)",
      "Smart Waitlist & WhatsApp Queue Pager",
      "Automated WhatsApp e-Bill & Diner CRM",
    ];

  return (
    <div
      id="mindzed-audit-pdf-root"
      className="w-[794px] min-h-[1123px] bg-[#0c0c0e] text-white p-10 font-sans relative flex flex-col justify-between select-none box-border"
      style={{
        backgroundImage: "radial-gradient(circle at 10% 10%, rgba(237, 28, 36, 0.08) 0%, transparent 60%)",
      }}
    >
      {/* 1. TOP HEADER & BRAND BAR */}
      <div>
        <div className="flex justify-between items-start pb-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <img
              src="/logos/MindZedLogo.png"
              alt="MindZed Technologies"
              className="h-10 w-auto object-contain"
            />
            <div className="border-l border-white/10 pl-3">
              <span className="text-[10px] text-white/50 tracking-wider uppercase font-semibold block">
                Enterprise Digital Transformation
              </span>
              <span className="text-[9px] text-red-400 font-mono tracking-widest uppercase">
                Field Intelligence Suite
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase bg-red-500/15 border border-red-500/40 text-red-400">
              CONFIDENTIAL GROUND AUDIT
            </span>
            <p className="text-[10px] font-mono text-white/50 mt-1.5">
              REF #{recon.id.slice(-8).toUpperCase()} • {new Date(recon.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </p>
          </div>
        </div>

        {/* 2. TARGET OUTLET HERO */}
        <div className="mt-6 p-6 rounded-2xl bg-[#141417] border border-white/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 h-32 w-32 bg-red-500/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex justify-between items-start gap-4">
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 inline-block mb-1.5">
                Verified Outlet Audit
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
                  Full Address: {recon.address}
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

        {/* 3. DIGITAL HEALTH INDEX & AUDIT SUMMARY */}
        <div className="grid grid-cols-12 gap-5 mt-6">
          {/* Health Index Dial Card */}
          <div className="col-span-5 p-5 rounded-2xl bg-[#141417] border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-[9px] font-black uppercase tracking-widest text-white/50">
                  Digital Health Index
                </span>
                <span
                  className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                    isHighFriction
                      ? "bg-red-500/20 text-red-400 border-red-500/30"
                      : "bg-amber-400/20 text-amber-300 border-amber-400/30"
                  }`}
                >
                  {isHighFriction ? "High Friction" : "Moderate Adoption"}
                </span>
              </div>

              <div className="flex items-baseline gap-2 my-2">
                <span className={`text-5xl font-black font-mono tracking-tight ${isHighFriction ? "text-red-500" : "text-amber-400"}`}>
                  {score}
                </span>
                <span className="text-base font-bold text-white/30">/ 100</span>
              </div>

              <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden my-3">
                <div
                  className={`h-full ${isHighFriction ? "bg-red-500" : "bg-amber-400"}`}
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>

            <p className="text-[10px] text-white/60 leading-relaxed mt-2 pt-2 border-t border-white/5">
              Comprehensive diagnosis of point-of-sale friction, direct dine margins, table waitlist automation, and guest CRM capture.
            </p>
          </div>

          {/* Key Metric Highlights Card */}
          <div className="col-span-7 p-5 rounded-2xl bg-[#141417] border border-white/10 flex flex-col justify-between">
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-white/50 block mb-2">
                Executive Hook & Strategy
              </span>
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-400 mb-3">
                🎯 {calculation.primaryHook || "0% Commission Direct Ordering & Customer Data Retention"}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                  <span className="text-[9px] text-white/40 uppercase block">WhatsApp / Mobile</span>
                  <span className="font-mono font-bold text-white text-[11px]">
                    {recon.contactWhatsapp || recon.contactPhone || "Recorded"}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                  <span className="text-[9px] text-white/40 uppercase block">Official Email</span>
                  <span className="font-mono text-white/80 text-[11px] truncate block" title={recon.contactEmail || "N/A"}>
                    {recon.contactEmail || "Provided in field"}
                  </span>
                </div>
              </div>
            </div>

            {recon.managerWishlist && (
              <div className="mt-3 p-2.5 rounded-xl bg-black/40 border border-white/10 text-[11px] italic text-white/80">
                &ldquo;{recon.managerWishlist}&rdquo;
              </div>
            )}
          </div>
        </div>

        {/* 4. IDENTIFIED BOTTLENECKS */}
        {bottlenecks.length > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-black uppercase tracking-wider text-red-400 mb-2.5 flex items-center gap-1.5">
              <span>⚠️</span>
              <span>Identified Operational Bottlenecks ({bottlenecks.length})</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {bottlenecks.slice(0, 6).map((b, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-200 flex items-start gap-2"
                >
                  <span className="text-red-400 font-bold shrink-0 mt-0.5">•</span>
                  <span className="leading-snug">{b}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. RECOMMENDED SOLUTION ROADMAP */}
        <div className="mt-6">
          <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400 mb-2.5 flex items-center gap-1.5">
            <span>💡</span>
            <span>Recommended MindZed Optimization Roadmap</span>
          </h3>
          <div className="space-y-2">
            {recommendedServices.map((service, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-white flex items-center gap-3"
              >
                <span className="h-5 w-5 rounded-full bg-emerald-500/25 text-emerald-400 flex items-center justify-center text-[10px] shrink-0 font-mono">
                  {idx + 1}
                </span>
                <span>{service}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. CORPORATE FOOTER WITH VERIFIED AUDIT STAMP, OFFICIAL CONTACT & BACKLINK */}
      <div className="mt-8 pt-5 border-t border-white/10 flex justify-between items-center gap-4">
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
            className="w-16 h-16 object-contain opacity-95"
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
