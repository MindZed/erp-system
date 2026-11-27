"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { convertWonLeadWithProject, deleteLead } from "@/actions/leads/lead.actions";
import { LeadStatus } from "@prisma/client";
import CsvImportModal from "@/app/dashboard/leads/components/CsvImportModal";
import BulkOutboundModal from "@/app/dashboard/leads/components/BulkOutboundModal";
import LeadKanbanBoard from "./LeadKanbanBoard";
import CurrencyValue from "@/app/components/ui/CurrencyValue";
import { CURRENCY_OPTIONS } from "@/lib/currency";

interface CategoryLeadsClientProps {
  category: any;
  leads: any[];
}

export default function CategoryLeadsClient({ category, leads }: CategoryLeadsClientProps) {
  const router = useRouter();
  const [boardLeads, setBoardLeads] = useState<any[]>(leads);
  const [viewMode, setViewMode] = useState<"LIST" | "KANBAN">("KANBAN");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "ALL">("ALL");
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [wonLeadModalTarget, setWonLeadModalTarget] = useState<any | null>(null);
  const [convertCurrency, setConvertCurrency] = useState("INR");
  const [createInitialProject, setCreateInitialProject] = useState(true);
  const [initialProjectName, setInitialProjectName] = useState("");
  const [initialBudget, setInitialBudget] = useState("");
  const [isConverting, setIsConverting] = useState(false);

  useEffect(() => {
    setBoardLeads(leads);
  }, [leads]);

  const totalPipelineValue = boardLeads.reduce(
    (sum, l) => sum + (l.estimatedValue || 0),
    0
  );

  const openConvertWonModal = (lead: any) => {
    setWonLeadModalTarget(lead);
    setInitialProjectName(
      `${lead.companyName || `${lead.firstName} ${lead.lastName || ""}`.trim()} - Project`
    );
    setInitialBudget(lead.estimatedValue ? String(lead.estimatedValue) : "");
    setCreateInitialProject(true);
    setConvertCurrency("INR");
  };

  const handleConvertWonLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wonLeadModalTarget) return;
    setIsConverting(true);
    try {
      const budget = initialBudget ? Number(initialBudget) : undefined;
      await convertWonLeadWithProject(wonLeadModalTarget.id, {
        preferredCurrency: convertCurrency,
        createProject: createInitialProject,
        projectName: initialProjectName,
        budgetAmount: budget,
      });
      toast.success(
        createInitialProject
          ? "Converted to Client & initialized Project!"
          : "Converted lead to Client!"
      );
      setWonLeadModalTarget(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to convert lead.");
    } finally {
      setIsConverting(false);
    }
  };

  const filteredLeads = boardLeads.filter((lead) => {
    const matchesSearch =
      !search.trim() ||
      lead.firstName?.toLowerCase().includes(search.toLowerCase()) ||
      lead.lastName?.toLowerCase().includes(search.toLowerCase()) ||
      lead.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      lead.email?.toLowerCase().includes(search.toLowerCase()) ||
      lead.phone?.includes(search);

    const matchesStatus = statusFilter === "ALL" || lead.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleToggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      } else {
        if (prev.length >= 20) {
          toast.error("Maximum 20 leads can be selected at once (Daily Outreach Cap).");
          return prev;
        }
        return [...prev, id];
      }
    });
  };

  const handleSelectAll = () => {
    if (
      selectedLeadIds.length === Math.min(20, filteredLeads.length) &&
      selectedLeadIds.length > 0
    ) {
      setSelectedLeadIds([]);
    } else {
      const top20 = filteredLeads.slice(0, 20).map((l) => l.id);
      setSelectedLeadIds(top20);
      if (filteredLeads.length > 20) {
        toast("Selected first 20 leads (Daily Outreach Cap limit).", { icon: "ℹ️" });
      }
    }
  };

  const selectedLeadsObjects = leads.filter((l) => selectedLeadIds.includes(l.id));

  const getStatusBadge = (st: LeadStatus) => {
    switch (st) {
      case "NEW":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-surface-elevated text-text-secondary border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-secondary" />
            New
          </span>
        );
      case "CONTACTED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-status-info/10 text-status-info border border-status-info/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-info" />
            Contacted
          </span>
        );
      case "QUALIFIED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-status-warning/10 text-status-warning border border-status-warning/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-warning" />
            Qualified
          </span>
        );
      case "PROPOSAL":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-primary/10 text-primary border border-primary/20">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            Proposal
          </span>
        );
      case "NEGOTIATION":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-action-red/10 text-action-red border border-action-red/20">
            <span className="w-1.5 h-1.5 rounded-full bg-action-red" />
            Negotiation
          </span>
        );
      case "WON":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-status-success/10 text-status-success border border-status-success/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            Won
          </span>
        );
      case "LOST":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-surface-elevated text-text-muted border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
            Lost
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-surface-elevated text-text-muted">
            {st}
          </span>
        );
    }
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16">
      {/* Dynamic Context Header */}
      <section className="w-full pt-1 pb-2">
        <div className="flex flex-col gap-3">
          {/* Breadcrumbs & Fast Metrics Pill */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-body-sm text-[11px] text-text-muted">
              <Link href="/dashboard/leads" className="hover:text-text-primary transition-colors">
                Operations &amp; CRM
              </Link>
              <span>/</span>
              <Link href="/dashboard/leads" className="hover:text-text-primary transition-colors">
                Leads &amp; Pipeline
              </Link>
              <span>/</span>
              <span className="text-text-primary font-medium">{category.name}</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-card border border-border-subtle text-text-secondary text-[11px] font-data-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                Pipeline Velocity: <span className="text-text-primary font-semibold">18.4 Days</span>
              </div>
              {totalPipelineValue > 0 && (
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-card border border-border-subtle text-text-secondary text-[11px] font-data-mono">
                  Weighted Value:{" "}
                  <span className="text-text-primary font-semibold">
                    <CurrencyValue value={totalPipelineValue} currency="INR" />
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Main Headline & Global Action Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-[26px] leading-[32px] font-bold text-text-primary tracking-tight">
                  {category.name}
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-primary-container/20 text-primary border border-border-accent/40 font-data-mono text-[10px] tracking-wide uppercase">
                  Sector Active
                </span>
              </div>
              <p className="font-body-md text-xs text-text-secondary mt-0.5">
                Manage {leads.length} inbound and outbound leads across qualification stages.
              </p>
            </div>

            {/* Controls Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              {/* View Switcher */}
              <div className="flex items-center p-0.5 rounded-lg bg-surface-elevated border border-border-subtle">
                <button
                  type="button"
                  onClick={() => setViewMode("LIST")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs transition-colors ${
                    viewMode === "LIST"
                      ? "bg-surface-card text-text-primary font-semibold shadow-sm border border-border-subtle"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">view_list</span>
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("KANBAN")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs transition-colors ${
                    viewMode === "KANBAN"
                      ? "bg-surface-card text-text-primary font-semibold shadow-sm border border-border-subtle"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px] text-action-red">view_kanban</span>
                  <span>Kanban</span>
                </button>
              </div>

              {/* Search Filter */}
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-2.5 text-text-muted text-[16px]">
                  search
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search lead, company..."
                  className="h-9 w-52 pl-8 pr-3 bg-surface-card text-text-primary text-xs rounded-lg border border-border-subtle placeholder:text-text-muted focus:outline-none focus:border-border-accent transition-colors"
                />
              </div>

              {/* Import CSV */}
              <button
                type="button"
                onClick={() => setIsCsvModalOpen(true)}
                className="h-9 px-3 flex items-center gap-1.5 rounded-lg bg-surface-elevated text-text-secondary hover:text-text-primary border border-border-subtle hover:bg-surface-card transition-colors text-xs font-medium"
              >
                <span className="material-symbols-outlined text-[16px] text-text-muted">file_upload</span>
                <span>Import CSV</span>
              </button>

              {/* Bulk Outreach */}
              <button
                type="button"
                onClick={() => {
                  if (selectedLeadIds.length === 0) {
                    toast.error("Please select at least 1 lead using checkboxes.");
                    return;
                  }
                  setIsBulkModalOpen(true);
                }}
                className={`h-9 px-3.5 flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-all ${
                  selectedLeadIds.length > 0
                    ? "bg-status-success/15 border-status-success/30 text-status-success hover:bg-status-success/25"
                    : "bg-surface-elevated border-border-subtle text-text-muted"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">outgoing_mail</span>
                <span>Bulk Outreach</span>
                {selectedLeadIds.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-surface-card text-status-success font-data-mono text-[10px] border border-border-subtle">
                    {selectedLeadIds.length}
                  </span>
                )}
              </button>

              {/* New Lead */}
              <Link
                href={`/dashboard/leads/new?categoryId=${category.id}`}
                className="h-9 px-3.5 flex items-center gap-1.5 rounded-lg bg-action-red text-white hover:bg-action-red-hover transition-colors text-xs font-semibold shadow-sm shadow-action-red/20"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>New Lead</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main View Area */}
      {viewMode === "KANBAN" ? (
        <LeadKanbanBoard
          leads={filteredLeads}
          onLeadsChange={(updatedSubset) => {
            const byId = new Map(updatedSubset.map((l) => [l.id, l]));
            setBoardLeads((prev) => prev.map((l) => byId.get(l.id) || l));
          }}
          onPromptConvertWonLead={openConvertWonModal}
        />
      ) : (
        <div className="w-full bg-surface-panel rounded-xl overflow-hidden border border-border-subtle shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body-sm text-xs border-collapse whitespace-nowrap">
              <thead className="bg-surface-card/80 text-text-muted font-body-sm text-[11px] uppercase tracking-wider h-10 select-none border-b border-border-subtle">
                <tr>
                  <th className="px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        selectedLeadIds.length > 0 &&
                        selectedLeadIds.length === Math.min(20, filteredLeads.length)
                      }
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded bg-surface-panel accent-action-red cursor-pointer align-middle"
                    />
                  </th>
                  <th className="px-4 font-semibold text-text-secondary">CONTACT &amp; LEAD</th>
                  <th className="px-4 font-semibold text-text-secondary">COMPANY</th>
                  <th className="px-4 font-semibold text-text-secondary">COMMUNICATION VECTORS</th>
                  <th className="px-4 font-semibold text-text-secondary">PIPELINE STAGE</th>
                  <th className="px-4 font-semibold text-text-secondary">SCORE &amp; PRIORITY</th>
                  <th className="px-4 font-semibold text-text-secondary text-right">ESTIMATED VALUE</th>
                  <th className="px-4 font-semibold text-text-secondary text-center">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] text-text-secondary">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center text-text-muted">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <span className="material-symbols-outlined text-[32px] text-text-muted">
                          group_off
                        </span>
                        <p className="text-xs font-medium text-text-primary">No leads found in this sector.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const isSelected = selectedLeadIds.includes(lead.id);
                    return (
                      <tr
                        key={lead.id}
                        className={`hover:bg-surface-card/60 transition-colors group cursor-pointer ${
                          isSelected ? "bg-action-red/[0.04]" : ""
                        }`}
                      >
                        <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectLead(lead.id)}
                            className="w-4 h-4 rounded bg-surface-card accent-action-red cursor-pointer align-middle"
                          />
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-col min-w-0">
                            <Link
                              href={`/dashboard/leads/${lead.id}`}
                              className="font-headline-sm text-xs font-semibold text-text-primary group-hover:text-action-red transition-colors truncate"
                            >
                              {lead.firstName} {lead.lastName || ""}
                            </Link>
                            <span className="font-body-sm text-[11px] text-text-muted truncate">
                              {lead.email || lead.phone || "No direct contact info"}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-text-primary text-xs font-medium">
                          {lead.companyName || "Independent"}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-data-mono text-[11px]">
                            {lead.phone && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-status-success/10 text-status-success border border-status-success/20">
                                <span className="material-symbols-outlined text-[12px]">chat</span>
                                WhatsApp
                              </span>
                            )}
                            {lead.email && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-elevated text-text-muted border border-border-subtle">
                                <span className="material-symbols-outlined text-[12px]">mail</span>
                                Email
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          {getStatusBadge(lead.status)}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-data-mono text-xs text-text-primary font-semibold">
                              {lead.score ?? 50}/100
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-data-mono uppercase bg-surface-elevated text-text-muted border border-border-subtle">
                              {lead.priority || "MED"}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right font-data-mono text-xs font-semibold text-text-primary">
                          {lead.estimatedValue ? (
                            <CurrencyValue value={lead.estimatedValue} currency={lead.currency || "INR"} />
                          ) : (
                            <span className="text-text-muted">—</span>
                          )}
                        </td>

                        <td
                          className="px-4 py-3 text-center whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-center gap-1.5">
                            {lead.status === "WON" && !lead.convertedToClientId && (
                              <button
                                type="button"
                                onClick={() => openConvertWonModal(lead)}
                                className="px-2 py-1 rounded bg-status-success/20 text-status-success hover:bg-status-success/30 text-[11px] font-semibold transition-colors"
                              >
                                Convert
                              </button>
                            )}
                            <Link
                              href={`/dashboard/leads/${lead.id}`}
                              className="px-2.5 py-1 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary text-[11px] font-medium rounded border border-border-subtle transition-colors inline-flex items-center gap-1"
                            >
                              <span>Chat</span>
                              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Convert Won Lead Modal */}
      {wonLeadModalTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-surface-panel border border-border-subtle p-6 rounded-2xl shadow-2xl w-full max-w-lg">
            <h2 className="font-display text-base font-semibold text-text-primary mb-2">
              Convert Won Lead to Enterprise Client
            </h2>
            <p className="font-body-sm text-xs text-text-secondary mb-4">
              Convert {wonLeadModalTarget.firstName} {wonLeadModalTarget.lastName || ""} into an active Client account with non-destructive data linkage.
            </p>

            <form onSubmit={handleConvertWonLead} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Preferred Currency
                </label>
                <select
                  value={convertCurrency}
                  onChange={(e) => setConvertCurrency(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none font-data-mono"
                >
                  {CURRENCY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="createProjectCheckbox"
                  checked={createInitialProject}
                  onChange={(e) => setCreateInitialProject(e.target.checked)}
                  className="w-4 h-4 rounded bg-surface-card accent-action-red cursor-pointer"
                />
                <label htmlFor="createProjectCheckbox" className="text-xs text-text-primary cursor-pointer">
                  Initialize kickoff project simultaneously
                </label>
              </div>

              {createInitialProject && (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Project Name
                    </label>
                    <input
                      type="text"
                      required
                      value={initialProjectName}
                      onChange={(e) => setInitialProjectName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1">
                      Quoted Budget ({convertCurrency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={initialBudget}
                      onChange={(e) => setInitialBudget(e.target.value)}
                      placeholder="0.00"
                      className="w-full h-10 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:border-border-accent focus:outline-none font-data-mono"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setWonLeadModalTarget(null)}
                  className="px-4 py-2 rounded-lg text-xs text-text-muted hover:text-text-primary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isConverting}
                  className="px-5 py-2 bg-status-success hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {isConverting ? "Converting..." : "Confirm Conversion"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        categories={[category]}
        defaultCategoryId={category.id}
        onSuccess={() => {
          setIsCsvModalOpen(false);
          router.refresh();
        }}
      />

      {/* Bulk Outbound Modal */}
      <BulkOutboundModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        selectedLeads={selectedLeadsObjects}
        onSuccess={() => {
          setIsBulkModalOpen(false);
          setSelectedLeadIds([]);
          router.refresh();
        }}
      />
    </div>
  );
}
