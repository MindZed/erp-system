"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { convertWonLeadWithProject, deleteLead } from "@/actions/leads/lead.actions";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import HeroSelect from "@/app/components/ui/HeroSelect";
import { LeadStatus } from "@prisma/client";
import CsvImportModal from "@/app/dashboard/leads/components/CsvImportModal";
import BulkOutboundModal from "@/app/dashboard/leads/components/BulkOutboundModal";
import LeadKanbanBoard from "./LeadKanbanBoard";
import { CURRENCY_OPTIONS } from "@/lib/currency";

const leadStatusColorMap: Record<string, HeroChipColor> = {
  NEW: "accent",
  CONTACTED: "warning",
  QUALIFIED: "accent",
  PROPOSAL: "warning",
  NEGOTIATION: "warning",
  WON: "success",
  LOST: "danger",
  ARCHIVED: "default",
};

export default function CategoryLeadsClient({ category, leads }: { category: any; leads: any[] }) {
  const router = useRouter();
  const [boardLeads, setBoardLeads] = useState<any[]>(leads);
  const [viewMode, setViewMode] = useState<"LIST" | "KANBAN">("LIST");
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
    if (selectedLeadIds.length === Math.min(20, filteredLeads.length) && selectedLeadIds.length > 0) {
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

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href="/dashboard/leads" className="text-white/40 hover:text-white transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <span className="text-white/20">/</span>
            <span className="text-sm font-bold uppercase tracking-wider" style={{ color: category.color || "#3b82f6" }}>
              {category.name}
            </span>
          </div>
          <h1 className="text-2xl font-black text-white uppercase tracking-wider">
            {category.name} Leads ({leads.length})
          </h1>
          <p className="text-white/40 text-xs mt-1">
            Outbound CRM &bull; 2-Way WhatsApp &amp; Email Communication Center
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* View Toggle: List vs Kanban */}
          <div className="inline-flex items-center p-1 rounded-xl bg-black/50 border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode("LIST")}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${
                viewMode === "LIST"
                  ? "bg-red-500 text-white shadow shadow-red-500/30"
                  : "text-white/50 hover:text-white"
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("KANBAN")}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${
                viewMode === "KANBAN"
                  ? "bg-red-500 text-white shadow shadow-red-500/30"
                  : "text-white/50 hover:text-white"
              }`}
            >
              Kanban
            </button>
          </div>

          {/* CSV Import */}
          <button
            type="button"
            onClick={() => setIsCsvModalOpen(true)}
            className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-white/10 flex items-center gap-2"
          >
            <span>📥</span> Import CSV
          </button>

          {/* Bulk Outbound Button */}
          <button
            type="button"
            onClick={() => {
              if (selectedLeadIds.length === 0) {
                toast.error("Please select at least 1 lead using checkboxes.");
                return;
              }
              setIsBulkModalOpen(true);
            }}
            className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border flex items-center gap-2 shadow-lg ${
              selectedLeadIds.length > 0
                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-emerald-500/10 hover:bg-emerald-500/30"
                : "bg-white/5 border-white/10 text-white/40 opacity-70"
            }`}
          >
            <span>🚀</span> Bulk Outbound {selectedLeadIds.length > 0 ? `(${selectedLeadIds.length})` : ""}
          </button>

          <Link
            href={`/dashboard/leads/new?categoryId=${category.id}`}
            className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20"
          >
            + New Lead
          </Link>
        </div>
      </div>

      {/* Filters & Selection Bar */}
      <div className="bg-white/5 border border-white/10 p-4 rounded-2xl mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex-1 w-full flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search by name, email, phone, company..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-white/30 text-xs focus:outline-none focus:border-red-500/50"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="w-full sm:w-56">
            <HeroSelect
              value={statusFilter}
              onChange={(val: any) =>
                setStatusFilter((typeof val === "string" ? val : val?.target?.value) as LeadStatus | "ALL")
              }
              options={[
                { value: "ALL", label: "All Statuses" },
                ...Object.values(LeadStatus).map((status) => ({ value: status, label: status })),
              ]}
            />
          </div>
        </div>

        {/* Selection summary pill */}
        {filteredLeads.length > 0 && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-xs text-white/60 hover:text-white font-mono uppercase underline"
            >
              {selectedLeadIds.length === Math.min(20, filteredLeads.length) && selectedLeadIds.length > 0
                ? "Deselect All"
                : `Select Top ${Math.min(20, filteredLeads.length)}`}
            </button>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-white/70 font-mono">
              {selectedLeadIds.length}/20 Selected
            </span>
          </div>
        )}
      </div>

      {/* Leads List or Kanban Pipeline */}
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
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-white/40 text-[10px] font-black uppercase tracking-widest border-b border-white/10">
                  <th className="p-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={
                        selectedLeadIds.length > 0 &&
                        selectedLeadIds.length === Math.min(20, filteredLeads.length)
                      }
                      onChange={handleSelectAll}
                      className="rounded border-white/20 bg-white/10 text-red-500 focus:ring-0 cursor-pointer"
                    />
                  </th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">Company</th>
                  <th className="p-4">Outreach Previews</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Score</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filteredLeads.length > 0 ? (
                  filteredLeads.map((lead) => {
                    const isSelected = selectedLeadIds.includes(lead.id);
                    return (
                      <tr
                        key={lead.id}
                        className={`hover:bg-white/[0.03] transition-colors group ${
                          isSelected ? "bg-red-500/[0.04]" : ""
                        }`}
                      >
                        <td className="p-4 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectLead(lead.id)}
                            className="rounded border-white/20 bg-white/10 text-red-500 focus:ring-0 cursor-pointer"
                          />
                        </td>

                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white font-bold text-xs shrink-0">
                              {lead.firstName?.charAt(0)}
                              {lead.lastName?.charAt(0) || ""}
                            </div>
                            <div>
                              <Link
                                href={`/dashboard/leads/${lead.id}`}
                                className="text-white font-bold hover:text-red-400 transition-colors"
                              >
                                {lead.firstName} {lead.lastName || ""}
                              </Link>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-white/40 font-mono">
                                {lead.phone && (
                                  <span className="flex items-center gap-1">
                                    <span className="text-emerald-400">WA:</span> {lead.phone}
                                  </span>
                                )}
                                {lead.phone && lead.email && <span>&bull;</span>}
                                {lead.email && <span>{lead.email}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="p-4">
                          <p className="text-white font-medium">{lead.companyName || "-"}</p>
                          <p className="text-white/40 text-[11px]">{lead.designation || "-"}</p>
                        </td>

                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {lead.whatsappMessage ? (
                              <span
                                className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono cursor-pointer"
                                title={lead.whatsappMessage}
                              >
                                WA Text Available
                              </span>
                            ) : (
                              <span className="text-white/20 text-[10px] font-mono">-</span>
                            )}

                            {lead.emailContent ? (
                              <span
                                className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-mono cursor-pointer"
                                title={lead.emailContent}
                              >
                                Email Body Available
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="p-4">
                          <HeroChip color={leadStatusColorMap[lead.status] || "default"} variant="soft">
                            {lead.status}
                          </HeroChip>
                        </td>

                        <td className="p-4">
                          <div className="flex items-center gap-1.5 font-mono">
                            <span className="text-white font-bold">{lead.score}</span>
                            {lead.score >= 40 && <span title="High Interest Lead">🔥</span>}
                          </div>
                        </td>

                        <td className="p-4 text-right">
                          <Link
                            href={`/dashboard/leads/${lead.id}`}
                            className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl transition-all border border-white/10 inline-flex items-center gap-1.5"
                          >
                            <span>💬</span> Chat &amp; Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-white/40 text-sm">
                      No leads found matching your criteria. Import leads using the CSV button above!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Convert Won Lead Modal */}
      {wonLeadModalTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setWonLeadModalTarget(null)}
        >
          <div
            className="w-full max-w-lg bg-[#121212] border border-white/15 rounded-3xl p-6 md:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-black uppercase tracking-wider text-white">
                  Deal Won — Convert Lead
                </h3>
                <p className="text-xs text-white/50 mt-1">
                  Convert {wonLeadModalTarget.firstName} {wonLeadModalTarget.lastName || ""} into an active Client account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWonLeadModalTarget(null)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConvertWonLead} className="space-y-4">
              <div>
                <HeroSelect
                  label="Preferred Client Currency"
                  value={convertCurrency}
                  onChange={(val: any) => setConvertCurrency(typeof val === "string" ? val : "INR")}
                  options={CURRENCY_OPTIONS}
                />
              </div>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createInitialProject}
                  onChange={(e) => setCreateInitialProject(e.target.checked)}
                  className="rounded border-white/20 bg-white/10 text-red-500"
                />
                <div>
                  <span className="text-xs font-bold text-white block">Initialize Starter Project</span>
                  <span className="text-[11px] text-white/45">
                    Creates a linked project immediately under this client
                  </span>
                </div>
              </label>

              {createInitialProject && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-white/50 mb-1.5">
                      Project Name
                    </label>
                    <input
                      type="text"
                      required
                      value={initialProjectName}
                      onChange={(e) => setInitialProjectName(e.target.value)}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-red-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-white/50 mb-1.5">
                      Estimated Budget ({convertCurrency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={initialBudget}
                      onChange={(e) => setInitialBudget(e.target.value)}
                      placeholder="Optional"
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-red-500 outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setWonLeadModalTarget(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold uppercase text-white/70 border border-white/10"
                >
                  Later
                </button>
                <button
                  type="submit"
                  disabled={isConverting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50"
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
        onSuccess={() => router.refresh()}
      />

      {/* Bulk Outbound Modal */}
      <BulkOutboundModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        selectedLeads={selectedLeadsObjects}
        onSuccess={() => {
          setSelectedLeadIds([]);
          router.refresh();
        }}
      />
    </div>
  );
}
