// src/app/dashboard/recon/page.tsx

import Link from "next/link";
import { getFieldRecons, getReconTemplates } from "@/actions/recon/recon.actions";
import ReconHubClient from "./components/ReconHubClient";

export const metadata = {
  title: "Field Recon • Ground Audit Suite | MindZed ERP",
  description: "Mobile-first in-field ground survey and consultative tech audit engine.",
};

export default async function ReconDashboardPage() {
  const [recons, templates] = await Promise.all([
    getFieldRecons(),
    getReconTemplates(),
  ]);

  // Aggregate Key Stats
  const totalAudits = recons.length;
  const hotLeads = recons.filter((r) => r.overallOpportunity >= 68).length;
  const totalLeakage = recons.reduce((acc, r) => acc + (r.estimatedMonthlyLeak || 0), 0);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 inline-block mb-2">
            Field Intelligence & Ground Surveys
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
            Field Recon Hub
          </h1>
          <p className="text-xs text-white/60 mt-1">
            Conduct 2-minute consultative audits door-to-door to diagnose operational leaks and auto-generate CRM leads.
          </p>
        </div>

        {/* Primary Action Button */}
        <Link
          href="/dashboard/recon/new"
          className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-red-500 hover:bg-red-600 text-white text-xs font-black uppercase tracking-wider transition-all shadow-xl shadow-red-500/25 flex items-center justify-center gap-2"
        >
          <span>🚀</span>
          <span>Start Ground Audit</span>
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-zGrey-1 border border-white/10 space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-white/40">
            Total Audits Conducted
          </span>
          <div className="text-3xl font-black text-white font-mono">{totalAudits}</div>
          <span className="text-[11px] text-white/50 block">Across Park Street & Kolkata clusters</span>
        </div>

        <div className="p-5 rounded-2xl bg-zGrey-1 border border-white/10 space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
            🔥 Hot Opportunities
          </span>
          <div className="text-3xl font-black text-amber-400 font-mono">{hotLeads}</div>
          <span className="text-[11px] text-amber-300/60 block">High operational pain & readiness</span>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-red-500/10 to-zGrey-1 border border-red-500/20 space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-red-400">
            Identified Monthly Bleed
          </span>
          <div className="text-3xl font-black text-white font-mono">
            ₹{Math.round(totalLeakage / 1000)}k
            <span className="text-xs text-white/40 font-normal"> / mo</span>
          </div>
          <span className="text-[11px] text-red-300/70 block">Uncovered across all surveyed cafes</span>
        </div>
      </div>

      {/* Client Filter & Audits List View */}
      <ReconHubClient initialRecons={recons} initialTemplates={templates} />
    </div>
  );
}
