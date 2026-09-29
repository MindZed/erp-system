// src/app/dashboard/recon/components/ReconHubClient.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import MarkdownImportModal from "./MarkdownImportModal";
import ClusterManagerModal from "./ClusterManagerModal";
import { ReconClusterItem } from "@/lib/recon/types";
import { deleteFieldRecon, deleteReconTemplate } from "@/actions/recon/recon.actions";
import toast from "react-hot-toast";

interface ReconHubClientProps {
  initialRecons: any[];
  initialTemplates: any[];
  initialClusters?: ReconClusterItem[];
}

export default function ReconHubClient({
  initialRecons,
  initialTemplates,
  initialClusters = [],
}: ReconHubClientProps) {
  const [activeTab, setActiveTab] = useState<"AUDITS" | "TEMPLATES">("AUDITS");
  const [recons, setRecons] = useState(initialRecons);
  const [templates, setTemplates] = useState(initialTemplates);
  const [clusters, setClusters] = useState<ReconClusterItem[]>(initialClusters);

  const [search, setSearch] = useState("");
  const [selectedCluster, setSelectedCluster] = useState("ALL");

  // Modals state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any | null>(null);
  const [isClusterModalOpen, setIsClusterModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Filter recons
  const filteredRecons = recons.filter((recon) => {
    const matchesSearch =
      !search ||
      recon.businessName?.toLowerCase().includes(search.toLowerCase()) ||
      recon.managerName?.toLowerCase().includes(search.toLowerCase()) ||
      recon.cluster?.toLowerCase().includes(search.toLowerCase());

    const matchesCluster =
      selectedCluster === "ALL" || recon.cluster === selectedCluster;

    return matchesSearch && matchesCluster;
  });

  // Filter templates
  const filteredTemplates = templates.filter((tpl) => {
    return (
      !search ||
      tpl.title?.toLowerCase().includes(search.toLowerCase()) ||
      tpl.industry?.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Delete Audit
  const handleDeleteAudit = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete audit for "${name}"?`)) return;

    try {
      setIsDeleting(id);
      const res = await deleteFieldRecon(id);
      if (res.success) {
        toast.success(`Deleted audit for "${name}"`);
        setRecons(recons.filter((r) => r.id !== id));
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete audit");
    } finally {
      setIsDeleting(null);
    }
  };

  // Delete Template
  const handleDeleteTemplate = async (id: string, title: string) => {
    if (!confirm(`Delete template "${title}"?`)) return;

    try {
      setIsDeleting(id);
      const res = await deleteReconTemplate(id);
      if (res.success) {
        toast.success(`Template "${title}" deleted`);
        setTemplates(templates.filter((t) => t.id !== id));
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete template");
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Tab Switcher & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        {/* Tabs */}
        <div className="flex rounded-xl bg-black/40 p-1 border border-white/10">
          <button
            onClick={() => setActiveTab("AUDITS")}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === "AUDITS"
                ? "bg-red-500 text-white shadow-md shadow-red-500/25"
                : "text-white/50 hover:text-white"
            }`}
          >
            📋 Ground Audits ({recons.length})
          </button>
          <button
            onClick={() => setActiveTab("TEMPLATES")}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === "TEMPLATES"
                ? "bg-red-500 text-white shadow-md shadow-red-500/25"
                : "text-white/50 hover:text-white"
            }`}
          >
            📑 Survey Forms / .md ({templates.length})
          </button>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsClusterModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold transition-all flex items-center gap-1.5"
            title="Add or edit target clusters and areas"
          >
            <span>📍</span>
            <span>Clusters ({clusters.length})</span>
          </button>

          <button
            onClick={() => {
              setEditingTemplate(null);
              setIsImportModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5"
          >
            <span>➕</span>
            <span>New AI Form (.md)</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === "AUDITS"
                ? "Search business name, manager, cluster..."
                : "Search survey templates..."
            }
            className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs placeholder:text-white/30 focus:border-red-500 focus:outline-none transition-colors"
          />
        </div>

        {/* Cluster Filter for Audits Tab */}
        {activeTab === "AUDITS" && (
          <div className="shrink-0">
            <select
              value={selectedCluster}
              onChange={(e) => setSelectedCluster(e.target.value)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:border-red-500 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Clusters / Areas</option>
              {clusters.map((c) => (
                <option key={c.id} value={c.name}>
                  📍 {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: SUBMISSIONS / AUDITS */}
      {activeTab === "AUDITS" && (
        <div className="space-y-3">
          {filteredRecons.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-zGrey-1 border border-white/10 space-y-4">
              <span className="text-4xl block">📋</span>
              <div className="space-y-1">
                <h3 className="text-base font-black text-white uppercase">
                  No Ground Audits Found
                </h3>
                <p className="text-xs text-white/50 max-w-sm mx-auto">
                  No audits match your filter. Start a new survey or pick a template to run in the field.
                </p>
              </div>
              <Link
                href="/dashboard/recon/new"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white text-xs font-black uppercase tracking-wider transition-all"
              >
                <span>🚀 Start In-Field Audit</span>
              </Link>
            </div>
          ) : (
            filteredRecons.map((recon) => {
              const isHot = recon.overallOpportunity >= 68;

              return (
                <div
                  key={recon.id}
                  className="p-5 rounded-2xl bg-zGrey-1 border border-white/10 hover:border-white/20 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-white group-hover:text-red-400 transition-colors truncate">
                        {recon.businessName}
                      </h3>
                      {isHot && (
                        <span className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 text-[10px] font-black uppercase tracking-wider shrink-0">
                          🔥 High Priority
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-white/50">
                      <span>📍 {recon.cluster || "General Area"}</span>
                      {recon.managerName && <span>• Mgr: {recon.managerName}</span>}
                      {recon.contactWhatsapp && (
                        <span className="font-mono text-white/70">
                          • 💬 {recon.contactWhatsapp}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Metrics & Actions */}
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-white/5 shrink-0">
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

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/recon/${recon.id}`}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all"
                      >
                        View Scorecard →
                      </Link>

                      <button
                        onClick={() => handleDeleteAudit(recon.id, recon.businessName)}
                        disabled={isDeleting === recon.id}
                        className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs transition-colors"
                        title="Delete audit submission"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: TEMPLATES (.md FORMS) */}
      {activeTab === "TEMPLATES" && (
        <div className="space-y-3">
          {filteredTemplates.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-zGrey-1 border border-white/10 space-y-4">
              <span className="text-4xl block">📑</span>
              <div className="space-y-1">
                <h3 className="text-base font-black text-white uppercase">
                  No Survey Templates Found
                </h3>
                <p className="text-xs text-white/50 max-w-sm mx-auto">
                  Import a Markdown (.md) survey from any AI to create mobile swipe cards for your field agents.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingTemplate(null);
                  setIsImportModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider transition-all"
              >
                <span>➕ Create First Template</span>
              </button>
            </div>
          ) : (
            filteredTemplates.map((template) => {
              let parsed: any = {};
              try {
                parsed = JSON.parse(template.parsedJson || "{}");
              } catch {}

              const qCount =
                parsed.sections?.reduce(
                  (acc: number, s: any) => acc + (s.questions?.length || 0),
                  0
                ) || 0;

              return (
                <div
                  key={template.id}
                  className="p-5 rounded-2xl bg-zGrey-1 border border-white/10 hover:border-white/20 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-white group-hover:text-emerald-400 transition-colors">
                        {template.title}
                      </h3>
                      {template.isDefault && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-black uppercase tracking-wider shrink-0">
                          Official Form
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-white/50 line-clamp-1">
                      {template.description || "Custom AI Ground Audit Template"}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/40">
                      <span>🏷️ {template.industry}</span>
                      <span>• {parsed.sections?.length || 0} Section Cards</span>
                      <span>• {qCount} Questions</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-white/5 shrink-0">
                    <Link
                      href={`/dashboard/recon/new?templateId=${template.id}`}
                      className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-red-500/20"
                    >
                      🚀 Run Survey
                    </Link>

                    <button
                      onClick={() => {
                        setEditingTemplate(template);
                        setIsImportModalOpen(true);
                      }}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all"
                    >
                      ✏️ Edit .md
                    </button>

                    {!template.isDefault && (
                      <button
                        onClick={() => handleDeleteTemplate(template.id, template.title)}
                        disabled={isDeleting === template.id}
                        className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs transition-colors"
                        title="Delete template"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* AI Markdown Importer & Editor Modal */}
      <MarkdownImportModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          setEditingTemplate(null);
        }}
        editingTemplate={editingTemplate}
        onTemplateCreated={(newTpl) => {
          if (editingTemplate) {
            setTemplates(templates.map((t) => (t.id === newTpl.id ? newTpl : t)));
          } else {
            setTemplates([newTpl, ...templates]);
          }
        }}
      />

      {/* Cluster / Area Management Modal */}
      <ClusterManagerModal
        isOpen={isClusterModalOpen}
        onClose={() => setIsClusterModalOpen(false)}
        clusters={clusters}
        onClustersUpdated={(updated) => setClusters(updated)}
      />
    </div>
  );
}
