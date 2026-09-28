// src/app/dashboard/recon/components/ReconHubClient.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import MarkdownImportModal from "./MarkdownImportModal";

interface ReconHubClientProps {
  initialRecons: any[];
  initialTemplates: any[];
}

export default function ReconHubClient({
  initialRecons,
  initialTemplates,
}: ReconHubClientProps) {
  const [recons, setRecons] = useState(initialRecons);
  const [search, setSearch] = useState("");
  const [selectedCluster, setSelectedCluster] = useState("ALL");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Filter recons
  const filtered = recons.filter((recon) => {
    const matchesSearch =
      !search ||
      recon.businessName.toLowerCase().includes(search.toLowerCase()) ||
      recon.managerName?.toLowerCase().includes(search.toLowerCase()) ||
      recon.cluster?.toLowerCase().includes(search.toLowerCase());

    const matchesCluster =
      selectedCluster === "ALL" || recon.cluster === selectedCluster;

    return matchesSearch && matchesCluster;
  });

  return (
    <div className="space-y-4">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cafe name, manager, cluster..."
            className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-white text-xs placeholder:text-white/30 focus:border-red-500 focus:outline-none transition-colors"
          />
        </div>

        {/* AI Markdown Importer Trigger */}
        <button
          onClick={() => setIsImportModalOpen(true)}
          className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
        >
          <span>➕</span>
          <span>Import AI Form (.md)</span>
        </button>
      </div>

      {/* Audits List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-zGrey-1 border border-white/10 space-y-4">
            <span className="text-4xl block">📋</span>
            <div className="space-y-1">
              <h3 className="text-base font-black text-white uppercase">
                No Ground Audits Found
              </h3>
              <p className="text-xs text-white/50 max-w-sm mx-auto">
                No audits match your search. Start a new survey or import a Markdown audit template.
              </p>
            </div>
            <Link
              href="/dashboard/recon/new"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white text-xs font-black uppercase tracking-wider transition-all"
            >
              <span>🚀 Start First Audit</span>
            </Link>
          </div>
        ) : (
          filtered.map((recon) => {
            const isHot = recon.overallOpportunity >= 68;

            return (
              <div
                key={recon.id}
                className="p-5 rounded-2xl bg-zGrey-1 border border-white/10 hover:border-white/20 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-white group-hover:text-red-400 transition-colors">
                      {recon.businessName}
                    </h3>
                    {isHot && (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 text-[10px] font-black uppercase tracking-wider">
                        🔥 Hot Lead
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-white/50">
                    <span>📍 {recon.cluster}</span>
                    {recon.managerName && <span>• Mgr: {recon.managerName}</span>}
                    {recon.contactPhone && (
                      <span className="font-mono text-white/70">
                        • 📞 {recon.contactPhone}
                      </span>
                    )}
                  </div>
                </div>

                {/* Score & Actions */}
                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-white/5">
                  <div className="text-right">
                    <span className="text-[10px] text-white/40 uppercase block font-bold">
                      Health Score
                    </span>
                    <span
                      className={`text-base font-black font-mono ${
                        recon.techReadinessScore < 50
                          ? "text-red-400"
                          : "text-amber-400"
                      }`}
                    >
                      {recon.techReadinessScore}/100
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-white/40 uppercase block font-bold">
                      Est. Monthly Leak
                    </span>
                    <span className="text-base font-black font-mono text-red-400">
                      ₹{Math.round((recon.estimatedMonthlyLeak || 0) / 1000)}k
                    </span>
                  </div>

                  <Link
                    href={`/dashboard/recon/${recon.id}`}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black uppercase tracking-wider transition-all"
                  >
                    View Scorecard →
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* AI Import Modal */}
      <MarkdownImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </div>
  );
}
