// src/app/dashboard/recon/page.tsx

import Link from "next/link";
import { getFieldRecons, getReconTemplates, getReconClusters } from "@/actions/recon/recon.actions";
import ReconHubClient from "./components/ReconHubClient";

export const metadata = {
  title: "Field Recon & Survey Engine | MindZed ERP",
  description: "On-site technical evaluations, hardware telemetry audits, and automated diagnostic intake.",
};

export default async function ReconDashboardPage() {
  const [recons, templates, clusters] = await Promise.all([
    getFieldRecons(),
    getReconTemplates(),
    getReconClusters(),
  ]);

  // Aggregate Key Stats
  const totalAudits = recons.length;
  const hotLeads = recons.filter((r) => (r.overallOpportunity || 0) >= 68).length;
  const avgReadiness =
    totalAudits > 0
      ? Math.round(recons.reduce((acc, r) => acc + (r.techReadinessScore || 0), 0) / totalAudits)
      : 0;

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto w-full">
      {/* Title & Action Section */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-display">
              Field Recon & Survey Engine
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-card border border-border-subtle text-text-secondary text-[11px] font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
              NODE-TELEMETRY: ACTIVE
            </span>
          </div>
          <div className="w-10 h-[3px] bg-action-red rounded-full"></div>
          <p className="text-sm text-text-secondary pt-0.5">
            On-site technical evaluations, hardware telemetry audits, and automated diagnostic intake.
          </p>
        </div>

        {/* Action Cluster */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/dashboard/recon/new"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover text-white transition-all text-sm font-semibold shadow-sm"
          >
            <span className="text-base font-bold">+</span>
            <span>New Survey Visit</span>
          </Link>
        </div>
      </div>

      {/* 4-Metric Summary Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-surface-panel border border-border-subtle space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Total Audits Conducted
          </span>
          <div className="text-2xl font-bold text-white font-mono">{totalAudits}</div>
          <span className="text-[11px] text-text-secondary block">Door-to-door diagnostic surveys</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-panel border border-border-subtle space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-action-red">
            High Priority Targets
          </span>
          <div className="text-2xl font-bold text-action-red font-mono">{hotLeads}</div>
          <span className="text-[11px] text-text-secondary block">Critical operational bottlenecks flagged</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-panel border border-border-subtle space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-status-success">
            Active Survey Forms (.md)
          </span>
          <div className="text-2xl font-bold text-white font-mono">
            {templates.length}
            <span className="text-xs text-text-muted font-normal"> templates</span>
          </div>
          <span className="text-[11px] text-text-secondary block">Field-ready dynamic schemas</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-panel border border-border-subtle space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-status-info">
            Avg Tech Readiness
          </span>
          <div className="text-2xl font-bold text-status-info font-mono">
            {avgReadiness}
            <span className="text-xs text-text-muted font-normal"> / 100</span>
          </div>
          <span className="text-[11px] text-text-secondary block">Composite hardware & network health</span>
        </div>
      </div>

      {/* Split Master-Detail & Hub Client */}
      <ReconHubClient
        initialRecons={recons}
        initialTemplates={templates}
        initialClusters={clusters}
      />
    </div>
  );
}
