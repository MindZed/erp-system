// src/app/dashboard/recon/components/ReconHubClient.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import MarkdownImportModal from "./MarkdownImportModal";
import ClusterManagerModal from "./ClusterManagerModal";
import { ReconClusterItem } from "@/lib/recon/types";
import { deleteFieldRecon, deleteReconTemplate } from "@/actions/recon/recon.actions";
import toast from "react-hot-toast";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";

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
  const [selectedTemplateFilter, setSelectedTemplateFilter] = useState("ALL");
  const [selectedStatusTab, setSelectedStatusTab] = useState<"ALL" | "HOT" | "COMPLETED">("ALL");

  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(
    initialRecons[0]?.id || null
  );

  // Modals state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any | null>(null);
  const [isClusterModalOpen, setIsClusterModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; type: "audit" | "template" } | null>(null);

  // Filter recons
  const filteredRecons = recons.filter((recon) => {
    const matchesSearch =
      !search ||
      recon.businessName?.toLowerCase().includes(search.toLowerCase()) ||
      recon.managerName?.toLowerCase().includes(search.toLowerCase()) ||
      recon.cluster?.toLowerCase().includes(search.toLowerCase()) ||
      recon.address?.toLowerCase().includes(search.toLowerCase());

    const matchesCluster =
      selectedCluster === "ALL" || recon.cluster === selectedCluster;

    const matchesTemplate =
      selectedTemplateFilter === "ALL" || recon.templateId === selectedTemplateFilter;

    let matchesStatus = true;
    if (selectedStatusTab === "HOT") {
      matchesStatus = (recon.overallOpportunity || 0) >= 68;
    } else if (selectedStatusTab === "COMPLETED") {
      matchesStatus = recon.status === "SUBMITTED" || recon.status === "WON" || !recon.status;
    }

    return matchesSearch && matchesCluster && matchesTemplate && matchesStatus;
  });

  // Keep a valid selected recon
  const selectedRecon =
    filteredRecons.find((r) => r.id === selectedAuditId) ||
    filteredRecons[0] ||
    recons.find((r) => r.id === selectedAuditId) ||
    recons[0] ||
    null;

  // Filter templates
  const filteredTemplates = templates.filter((tpl) => {
    return (
      !search ||
      tpl.title?.toLowerCase().includes(search.toLowerCase()) ||
      tpl.industry?.toLowerCase().includes(search.toLowerCase()) ||
      tpl.description?.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Confirm delete handler
  const handleExecuteDelete = async () => {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      if (deleteTarget.type === "audit") {
        const res = await deleteFieldRecon(deleteTarget.id);
        if (res.success) {
          toast.success(`Deleted audit for "${deleteTarget.name}"`);
          const updated = recons.filter((r) => r.id !== deleteTarget.id);
          setRecons(updated);
          if (selectedAuditId === deleteTarget.id) {
            setSelectedAuditId(updated[0]?.id || null);
          }
        }
      } else {
        const res = await deleteReconTemplate(deleteTarget.id);
        if (res.success) {
          toast.success(`Template "${deleteTarget.name}" deleted`);
          setTemplates(templates.filter((t) => t.id !== deleteTarget.id));
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete item");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  // Helper to parse survey responses
  let surveyAnswersObj: Record<string, any> = {};
  if (selectedRecon?.surveyJson) {
    try {
      surveyAnswersObj = JSON.parse(selectedRecon.surveyJson);
    } catch {
      surveyAnswersObj = {};
    }
  }

  const formatIsoDate = (d: string | Date | undefined) => {
    if (!d) return "--";
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return "--";
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="space-y-4">
      {/* Top Filter & Cluster Rail */}
      <div className="p-3 bg-surface-panel rounded-xl flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 border border-border-subtle">
        {/* Search Input */}
        <div className="relative min-w-[280px] max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === "AUDITS"
                ? "Search site surveys, clients, cluster..."
                : "Search survey templates..."
            }
            className="w-full h-9 pl-4 pr-3 rounded-lg bg-surface-card border border-border-subtle text-white text-xs placeholder:text-text-muted focus:outline-none focus:border-border-accent transition-colors"
          />
        </div>

        {/* Tab & Cluster Selector Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 scrollbar-none text-xs">
          {/* Main Tab Toggle */}
          <div className="flex rounded-lg bg-surface-card p-0.5 border border-border-subtle shrink-0 mr-2">
            <button
              onClick={() => setActiveTab("AUDITS")}
              className={`px-3 py-1 rounded-md font-medium transition-all ${
                activeTab === "AUDITS"
                  ? "bg-surface-elevated text-white shadow-sm"
                  : "text-text-secondary hover:text-white"
              }`}
            >
              Audits ({recons.length})
            </button>
            <button
              onClick={() => setActiveTab("TEMPLATES")}
              className={`px-3 py-1 rounded-md font-medium transition-all ${
                activeTab === "TEMPLATES"
                  ? "bg-surface-elevated text-white shadow-sm"
                  : "text-text-secondary hover:text-white"
              }`}
            >
              Forms / .md ({templates.length})
            </button>
          </div>

          {activeTab === "AUDITS" && (
            <>
              <button
                onClick={() => setSelectedCluster("ALL")}
                className={`px-2.5 py-1 rounded shrink-0 transition-colors ${
                  selectedCluster === "ALL"
                    ? "bg-surface-elevated text-white font-medium border border-border-subtle"
                    : "bg-surface-card hover:bg-surface-elevated text-text-secondary hover:text-white"
                }`}
              >
                All Clusters <span className="text-text-muted ml-1 font-mono">{recons.length}</span>
              </button>
              {clusters.map((c) => {
                const count = recons.filter((r) => r.cluster === c.name).length;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCluster(c.name)}
                    className={`px-2.5 py-1 rounded shrink-0 transition-colors ${
                      selectedCluster === c.name
                        ? "bg-surface-elevated text-white font-medium border border-border-subtle"
                        : "bg-surface-card hover:bg-surface-elevated text-text-secondary hover:text-white"
                    }`}
                  >
                    {c.name} <span className="text-text-muted ml-1 font-mono">{count}</span>
                  </button>
                );
              })}
            </>
          )}
        </div>

        {/* Global Toolbar Action Buttons */}
        <div className="flex items-center gap-2 self-end xl:self-auto shrink-0">
          {activeTab === "AUDITS" && templates.length > 0 && (
            <div className="relative">
              <select
                value={selectedTemplateFilter}
                onChange={(e) => setSelectedTemplateFilter(e.target.value)}
                className="appearance-none h-8 pl-3 pr-8 rounded-lg bg-surface-card border border-border-subtle text-text-secondary hover:text-white text-xs cursor-pointer focus:outline-none"
              >
                <option value="ALL">Template: All Forms</option>
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={() => setIsClusterModalOpen(true)}
            className="h-8 px-3 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-white text-xs font-medium transition-colors"
          >
            Manage Clusters
          </button>

          <button
            onClick={() => {
              setEditingTemplate(null);
              setIsImportModalOpen(true);
            }}
            className="h-8 px-3 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-accent/50 text-action-red hover:text-action-red-hover text-xs font-semibold transition-colors"
          >
            + New AI Form (.md)
          </button>
        </div>
      </div>

      {/* VIEW 1: AUDITS MASTER-DETAIL SPLIT */}
      {activeTab === "AUDITS" && (
        <>
          {filteredRecons.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-surface-panel border border-border-subtle space-y-4">
              <div className="w-12 h-12 rounded-xl bg-surface-card border border-border-subtle flex items-center justify-center mx-auto text-xl text-text-muted">
                📋
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white font-display">
                  No Field Audits Found
                </h3>
                <p className="text-xs text-text-muted max-w-sm mx-auto">
                  No survey visits match your cluster or search filter. Launch a new survey visit in the field or pick a template.
                </p>
              </div>
              <Link
                href="/dashboard/recon/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm"
              >
                <span>+ Start Ground Survey Visit</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-12 gap-4 min-h-[740px] items-start">
              {/* LEFT COLUMN: Survey Submissions List (5 cols) */}
              <div className="col-span-12 lg:col-span-5 bg-surface-panel rounded-xl border border-border-subtle overflow-hidden flex flex-col shadow-sm">
                {/* List Header */}
                <div className="h-12 px-4 bg-surface-panel flex items-center justify-between border-b border-border-subtle">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-white font-display font-semibold">Submissions</span>
                    <span className="font-mono text-xs text-text-muted px-1.5 py-0.5 rounded bg-surface-card">
                      ({filteredRecons.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs">
                    <button
                      onClick={() => setSelectedStatusTab("ALL")}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        selectedStatusTab === "ALL"
                          ? "bg-surface-card text-white font-medium"
                          : "text-text-muted hover:text-text-secondary"
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setSelectedStatusTab("HOT")}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        selectedStatusTab === "HOT"
                          ? "bg-surface-card text-action-red font-medium"
                          : "text-text-muted hover:text-text-secondary"
                      }`}
                    >
                      Priority
                    </button>
                    <button
                      onClick={() => setSelectedStatusTab("COMPLETED")}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        selectedStatusTab === "COMPLETED"
                          ? "bg-surface-card text-white font-medium"
                          : "text-text-muted hover:text-text-secondary"
                      }`}
                    >
                      Submitted
                    </button>
                  </div>
                </div>

                {/* Submission List Items */}
                <div className="divide-y divide-border-subtle/40 max-h-[700px] overflow-y-auto">
                  {filteredRecons.map((recon) => {
                    const isSelected = selectedRecon?.id === recon.id;
                    const isHot = (recon.overallOpportunity || 0) >= 68;

                    return (
                      <div
                        key={recon.id}
                        onClick={() => setSelectedAuditId(recon.id)}
                        className={`p-4 cursor-pointer transition-colors relative ${
                          isSelected
                            ? "bg-surface-card border-l-[3px] border-l-action-red shadow-sm"
                            : "bg-surface-panel hover:bg-surface-card/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-semibold text-white truncate font-display">
                              {recon.businessName}
                            </h3>
                            <p className="text-xs text-text-secondary mt-0.5 truncate">
                              {recon.cluster || recon.businessArea || "General Cluster"}
                              {recon.address ? ` • ${recon.address}` : ""}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold font-mono tracking-wider shrink-0 ${
                              isHot
                                ? "bg-action-red/15 text-action-red border border-border-accent"
                                : "bg-status-success/15 text-status-success"
                            }`}
                          >
                            {isHot ? "HOT TARGET" : "COMPLETED"}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-text-muted">
                          <span className="truncate text-text-secondary">
                            {recon.primaryHook || "POS Hardware & Network Diagnostics"}
                          </span>
                          <span className="font-mono text-text-secondary shrink-0">
                            {formatIsoDate(recon.createdAt)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-border-subtle/30 text-xs">
                          <div className="flex items-center gap-1.5 text-text-muted truncate">
                            <span className="text-text-secondary text-[11px] truncate">
                              Mgr: {recon.managerName || "Direct Contact"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium ${
                                (recon.techReadinessScore || 0) >= 70
                                  ? "bg-status-success/10 text-status-success"
                                  : (recon.techReadinessScore || 0) >= 40
                                  ? "bg-status-warning/10 text-status-warning"
                                  : "bg-status-danger/10 text-status-danger"
                              }`}
                            >
                              Health: {recon.techReadinessScore || 0}/100
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT COLUMN: Selected Survey Details & AI Diagnostics (7 cols) */}
              {selectedRecon ? (
                <div className="col-span-12 lg:col-span-7 bg-surface-card rounded-xl p-6 shadow-sm border border-border-subtle space-y-6">
                  {/* Header & Action Row */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-border-subtle/40">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-white font-display">
                          {selectedRecon.businessName}
                        </h2>
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-status-success/15 text-status-success font-semibold">
                          AUDITED
                        </span>
                      </div>
                      <p className="text-xs text-text-secondary">
                        {selectedRecon.address || "Field Site Location Unregistered"}
                      </p>
                      <p className="text-xs text-text-muted">
                        POC:{" "}
                        <span className="text-text-secondary">
                          {selectedRecon.managerName || "Store Manager"} (
                          {selectedRecon.contactWhatsapp || selectedRecon.contactPhone || "No direct phone"}
                          )
                        </span>
                      </p>
                    </div>

                    {/* Top Detail Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/recon/${selectedRecon.id}`}
                        className="h-8 px-3 rounded-lg bg-surface-elevated hover:bg-surface-panel border border-border-subtle text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors shadow-sm"
                      >
                        <span>View Full Scorecard →</span>
                      </Link>

                      <button
                        onClick={() =>
                          setDeleteTarget({
                            id: selectedRecon.id,
                            name: selectedRecon.businessName,
                            type: "audit",
                          })
                        }
                        className="h-8 px-2.5 rounded-lg bg-status-danger/10 hover:bg-status-danger/20 text-status-danger text-xs transition-colors"
                        title="Delete audit submission"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Metadata Strip */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-surface-panel rounded-lg font-mono text-[11px] border border-border-subtle">
                    <div>
                      <span className="text-text-muted block text-[10px] uppercase">Survey ID</span>
                      <span className="text-white font-semibold">
                        SRV-{selectedRecon.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[10px] uppercase">Date & Time</span>
                      <span className="text-text-secondary">
                        {formatIsoDate(selectedRecon.createdAt)}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[10px] uppercase">Cluster</span>
                      <span className="text-text-secondary">
                        {selectedRecon.cluster || "General Area"}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[10px] uppercase">Industry</span>
                      <span className="text-text-secondary truncate block">
                        {selectedRecon.industry || "Hospitality / F&B"}
                      </span>
                    </div>
                  </div>

                  {/* SECTION 1: AI Technical Diagnostic Summary */}
                  <div className="bg-surface-elevated rounded-lg p-5 border-t-2 border-t-action-red shadow-sm space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[11px] text-status-info bg-status-info/10 px-2 py-0.5 rounded font-medium">
                          GEMINI AI AUDIT DIAGNOSTICS
                        </span>
                        <span className="text-text-muted text-[11px] font-mono">
                          Telemetry: Verified
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-text-muted text-xs">Readiness Score:</span>
                        <span className="font-mono font-bold text-white text-base">
                          {selectedRecon.techReadinessScore || 0}/100
                        </span>
                        <span
                          className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                            (selectedRecon.techReadinessScore || 0) >= 70
                              ? "text-status-success bg-status-success/10"
                              : "text-status-warning bg-status-warning/10"
                          }`}
                        >
                          {(selectedRecon.techReadinessScore || 0) >= 70
                            ? "High Compatibility"
                            : "Operational Upgrades Required"}
                        </span>
                      </div>
                    </div>

                    {/* Findings & Bottlenecks List */}
                    <div className="space-y-2.5 pt-1">
                      <div className="flex items-start gap-3 text-xs">
                        <span className="w-2 h-2 rounded-full bg-status-success shrink-0 mt-1.5"></span>
                        <div className="text-text-secondary">
                          <strong className="text-white font-medium">Primary Hook:</strong>{" "}
                          {selectedRecon.primaryHook ||
                            "In-field audit completed with operational telemetry recorded."}
                        </div>
                      </div>

                      {selectedRecon.managerWishlist && (
                        <div className="flex items-start gap-3 text-xs">
                          <span className="w-2 h-2 rounded-full bg-action-red shrink-0 mt-1.5"></span>
                          <div className="text-text-secondary">
                            <strong className="text-white font-medium">Manager Wishlist / Pain Points:</strong>{" "}
                            {selectedRecon.managerWishlist}
                          </div>
                        </div>
                      )}

                      {selectedRecon.surveyorNotes && (
                        <div className="flex items-start gap-3 text-xs">
                          <span className="w-2 h-2 rounded-full bg-status-warning shrink-0 mt-1.5"></span>
                          <div className="text-text-secondary">
                            <strong className="text-white font-medium">Field Surveyor Notes:</strong>{" "}
                            {selectedRecon.surveyorNotes}
                          </div>
                        </div>
                      )}

                      {selectedRecon.recommendedServices && selectedRecon.recommendedServices.length > 0 && (
                        <div className="flex items-start gap-3 text-xs">
                          <span className="w-2 h-2 rounded-full bg-status-info shrink-0 mt-1.5"></span>
                          <div className="text-text-secondary">
                            <strong className="text-white font-medium">Recommended Modules:</strong>{" "}
                            {selectedRecon.recommendedServices.join(", ")}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* SECTION 2: Form Responses & Field Telemetry Checklist */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-white font-display">
                        Field Telemetry Parameters
                      </h4>
                      <span className="text-xs font-mono text-text-muted">
                        {Object.keys(surveyAnswersObj).length} Recorded Points
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {Object.keys(surveyAnswersObj).length > 0 ? (
                        Object.entries(surveyAnswersObj).slice(0, 6).map(([key, val]) => (
                          <div key={key} className="p-3 bg-surface-panel rounded-lg border border-border-subtle space-y-1">
                            <div className="text-[11px] text-text-muted uppercase truncate">
                              {key.replace(/_/g, " ")}
                            </div>
                            <div className="font-mono text-xs text-white truncate">
                              {typeof val === "object" ? JSON.stringify(val) : String(val)}
                            </div>
                          </div>
                        ))
                      ) : (
                        <>
                          <div className="p-3 bg-surface-panel rounded-lg border border-border-subtle space-y-1">
                            <div className="text-[11px] text-text-muted uppercase">Opportunity Rating</div>
                            <div className="font-mono text-xs text-white">
                              {selectedRecon.overallOpportunity || 0} / 100
                            </div>
                          </div>
                          <div className="p-3 bg-surface-panel rounded-lg border border-border-subtle space-y-1">
                            <div className="text-[11px] text-text-muted uppercase">Revenue Leak Score</div>
                            <div className="font-mono text-xs text-white">
                              {selectedRecon.revenueLeakScore || 0} / 100
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Footer Action Card */}
                  <div className="p-4 rounded-xl bg-surface-panel border border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-white">Full In-Field Scorecard Available</div>
                      <div className="text-[11px] text-text-secondary">
                        View comprehensive question breakdowns, generate branded client audit PDFs, or convert to CRM lead.
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/recon/${selectedRecon.id}`}
                      className="px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shrink-0"
                    >
                      Open Scorecard & PDF →
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </>
      )}

      {/* VIEW 2: TEMPLATES (.md FORMS) */}
      {activeTab === "TEMPLATES" && (
        <div className="space-y-3">
          {filteredTemplates.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-surface-panel border border-border-subtle space-y-4">
              <div className="w-12 h-12 rounded-xl bg-surface-card border border-border-subtle flex items-center justify-center mx-auto text-xl text-text-muted">
                📑
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white font-display">
                  No Survey Templates Found
                </h3>
                <p className="text-xs text-text-muted max-w-sm mx-auto">
                  Import a Markdown (.md) survey created with Gemini or any LLM to generate interactive field audit forms.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingTemplate(null);
                  setIsImportModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all"
              >
                <span>+ Create First Form</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTemplates.map((template) => {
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
                    className="p-5 rounded-xl bg-surface-panel border border-border-subtle hover:border-border-strong transition-all flex flex-col justify-between gap-4 group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-white group-hover:text-action-red transition-colors font-display">
                          {template.title}
                        </h3>
                        {template.isDefault && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-status-success/15 text-status-success font-semibold shrink-0">
                            OFFICIAL
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-text-secondary line-clamp-2">
                        {template.description || "Custom AI Ground Audit Template"}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted font-mono pt-1">
                        <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle text-text-secondary">
                          {template.industry || "General"}
                        </span>
                        <span>• {parsed.sections?.length || 0} Sections</span>
                        <span>• {qCount} Questions</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-3 border-t border-border-subtle/40 justify-end shrink-0">
                      <Link
                        href={`/dashboard/recon/new?templateId=${template.id}`}
                        className="px-3.5 py-1.5 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm"
                      >
                        Run Survey
                      </Link>

                      <button
                        onClick={() => {
                          setEditingTemplate(template);
                          setIsImportModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-white text-xs font-medium transition-all"
                      >
                        Edit .md
                      </button>

                      {!template.isDefault && (
                        <button
                          onClick={() =>
                            setDeleteTarget({
                              id: template.id,
                              name: template.title,
                              type: "template",
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-status-danger/10 hover:bg-status-danger/20 text-status-danger text-xs transition-colors"
                          title="Delete template"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Markdown Importer / Editor Modal */}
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

      {/* Cluster Manager Modal */}
      <ClusterManagerModal
        isOpen={isClusterModalOpen}
        onClose={() => setIsClusterModalOpen(false)}
        clusters={clusters}
        onClustersUpdated={(updated) => setClusters(updated)}
      />

      {/* Confirmation Modal */}
      <HeroConfirmModal
        isOpen={!!deleteTarget}
        title={`Delete ${deleteTarget?.type === "audit" ? "Field Audit" : "Survey Form"}`}
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Confirm Delete"
        isDanger={true}
        isLoading={isDeleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleExecuteDelete}
      />
    </div>
  );
}
