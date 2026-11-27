"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  updateLeadStatus,
  deleteLead,
  convertLeadToClient,
} from "@/actions/leads/lead.actions";
import { LeadStatus } from "@prisma/client";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import LeadConversationCenter from "./LeadConversationCenter";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

export default function LeadDetailClient({
  lead,
  userRole,
}: {
  lead: any;
  userRole: string;
}) {
  const router = useRouter();
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);

  const [workspaceTab, setWorkspaceTab] = useState<"FIELDS" | "NOTES">("FIELDS");
  const [fieldSearch, setFieldSearch] = useState("");

  // Parse CSV custom fields
  let customFieldsObj: Record<string, any> = {};
  try {
    if (lead.customFields) {
      customFieldsObj = JSON.parse(lead.customFields);
    }
  } catch {}

  const customFieldEntries = Object.entries(customFieldsObj).filter(([key, val]) => {
    if (!fieldSearch.trim()) return true;
    const query = fieldSearch.toLowerCase();
    return (
      key.toLowerCase().includes(query) || String(val).toLowerCase().includes(query)
    );
  });

  const handleStatusChange = async (newStatus: LeadStatus) => {
    if (!newStatus || newStatus === lead.status) return;
    setIsUpdatingStatus(true);
    try {
      await updateLeadStatus(lead.id, newStatus);
      toast.success(`Status updated to ${newStatus}`);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || "Failed to update status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const executeConvert = async () => {
    setIsConverting(true);
    try {
      const client = await convertLeadToClient(lead.id);
      toast.success("Successfully converted lead to Client!");
      router.push(`/dashboard/clients/${client.id}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to convert lead");
      setIsConverting(false);
    }
  };

  const executeArchive = async () => {
    setIsArchiving(true);
    try {
      await deleteLead(lead.id);
      toast.success("Lead archived");
      router.push(`/dashboard/leads/categories/${lead.categoryId}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to archive lead");
      setIsArchiving(false);
    }
  };

  const getStatusBadge = (st: LeadStatus) => {
    switch (st) {
      case "NEW":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-surface-elevated text-text-secondary border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-secondary" />
            NEW
          </span>
        );
      case "CONTACTED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-status-info/10 text-status-info border border-status-info/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-info" />
            CONTACTED
          </span>
        );
      case "QUALIFIED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-status-warning/10 text-status-warning border border-status-warning/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-warning" />
            QUALIFIED
          </span>
        );
      case "PROPOSAL":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-primary/10 text-primary border border-primary/20">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            PROPOSAL
          </span>
        );
      case "NEGOTIATION":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-action-red/10 text-action-red border border-action-red/20">
            <span className="w-1.5 h-1.5 rounded-full bg-action-red" />
            IN NEGOTIATION
          </span>
        );
      case "WON":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-status-success/10 text-status-success border border-status-success/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            WON
          </span>
        );
      case "LOST":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-surface-elevated text-text-muted border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
            LOST
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-data-mono font-semibold uppercase bg-surface-elevated text-text-secondary">
            {st}
          </span>
        );
    }
  };

  const getInitials = (first?: string, last?: string) => {
    const f = (first || "L")[0].toUpperCase();
    const l = last ? last[0].toUpperCase() : "";
    return `${f}${l}`;
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16">
      {/* Top Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-border-subtle pt-1">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href={`/dashboard/leads/categories/${lead.categoryId}`}
            className="flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to {lead.category?.name || "Leads"}</span>
          </Link>
          <div className="h-3.5 w-px bg-border-subtle" />
          <div className="flex items-center gap-2">
            <h1 className="font-display text-base font-semibold text-text-primary tracking-tight">
              {lead.firstName} {lead.lastName || ""}
            </h1>
            {lead.companyName && (
              <span className="text-xs text-text-muted font-body">/ {lead.companyName}</span>
            )}
          </div>
          {getStatusBadge(lead.status)}
        </div>

        {/* Global Action CTAs */}
        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/leads/${lead.id}/edit`}
            className="h-9 px-3.5 rounded-lg bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
          >
            <span className="material-symbols-outlined text-[15px] text-text-muted">edit</span>
            <span>Edit Lead</span>
          </Link>

          {!lead.convertedToClientId && (
            <button
              type="button"
              onClick={() => setIsConvertModalOpen(true)}
              disabled={isConverting}
              className="h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm shadow-action-red/20 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]">badge</span>
              <span>Convert to Client</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsArchiveModalOpen(true)}
            className="h-9 px-3 rounded-lg text-text-muted hover:text-status-danger hover:bg-surface-elevated text-xs transition-colors border border-border-subtle"
            title="Archive Lead"
          >
            <span className="material-symbols-outlined text-[16px]">archive</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Split Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Panel: Contact Dossier & Intel (5 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Identity Card */}
          <div className="rounded-xl bg-surface-card p-4 border border-border-subtle shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-primary-container" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-surface-elevated flex items-center justify-center font-display font-bold text-base text-text-primary border border-border-subtle shrink-0">
                  {getInitials(lead.firstName, lead.lastName)}
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline-sm text-sm font-semibold text-text-primary truncate">
                      {lead.firstName} {lead.lastName || ""}
                    </span>
                    <span
                      className="material-symbols-outlined text-status-success text-[15px]"
                      title="Identity Verified"
                    >
                      verified
                    </span>
                  </div>
                  <span className="font-body-sm text-xs text-text-secondary truncate mt-0.5">
                    {lead.designation ? `${lead.designation} • ` : ""}
                    {lead.companyName || "Independent"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-status-success/10 text-status-success text-[11px] font-data-mono font-medium">
                  <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                  <span>{lead.score ?? 75}/100</span>
                </div>
                <span className="font-data-mono text-[10px] text-text-muted mt-1">
                  Added: {new Date(lead.createdAt).toLocaleDateString("en-GB")}
                </span>
              </div>
            </div>

            {/* Coordinates */}
            <div className="mt-4 pt-3 border-t border-border-subtle flex flex-col gap-2">
              {lead.phone && (
                <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-surface-elevated/40 border border-border-subtle">
                  <div className="flex items-center gap-2 text-text-muted min-w-0">
                    <span className="material-symbols-outlined text-[15px] text-text-secondary">call</span>
                    <span className="font-data-mono text-xs text-text-primary truncate">
                      {lead.phone}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-status-success/15 text-status-success font-data-mono text-[10px] uppercase font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                    WhatsApp
                  </span>
                </div>
              )}

              {lead.email && (
                <div className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-surface-elevated/40 border border-border-subtle">
                  <div className="flex items-center gap-2 text-text-muted min-w-0">
                    <span className="material-symbols-outlined text-[15px] text-text-secondary">mail</span>
                    <span className="font-body-md text-xs text-text-primary truncate">{lead.email}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-status-info/15 text-status-info font-data-mono text-[10px] uppercase font-medium">
                    Deliverable
                  </span>
                </div>
              )}

              {lead.city && (
                <div className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-surface-elevated/40 border border-border-subtle text-xs text-text-secondary">
                  <span className="material-symbols-outlined text-[15px] text-text-secondary">
                    location_on
                  </span>
                  <span>{lead.city}</span>
                </div>
              )}
            </div>
          </div>

          {/* Commercial Intel Card */}
          <div className="rounded-xl bg-surface-card p-4 border border-border-subtle shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
                Commercial Intel
              </span>
              <span className="font-data-mono text-[11px] text-primary uppercase">
                {lead.priority || "MEDIUM"} PRIORITY
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-3">
              <div className="flex flex-col p-2.5 rounded-lg bg-surface-panel border border-border-subtle">
                <span className="font-body-sm text-[10px] text-text-muted uppercase">
                  Estimated Value
                </span>
                <span className="font-display text-sm font-semibold text-text-primary mt-0.5">
                  {lead.estimatedValue ? (
                    <CurrencyValue value={lead.estimatedValue} currency={lead.currency || "INR"} />
                  ) : (
                    "Unquoted"
                  )}
                </span>
              </div>

              <div className="flex flex-col p-2.5 rounded-lg bg-surface-panel border border-border-subtle">
                <span className="font-body-sm text-[10px] text-text-muted uppercase">Vertical</span>
                <span className="font-headline-sm text-xs font-semibold text-text-primary mt-0.5 truncate">
                  {lead.category?.name || "General"}
                </span>
              </div>
            </div>

            {/* Pipeline Stage Quick Switcher */}
            <div className="mt-3 pt-3 border-t border-border-subtle">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-text-muted font-body-sm">Pipeline Stage:</span>
                {isUpdatingStatus && (
                  <span className="text-[10px] text-status-warning font-data-mono animate-pulse">
                    Updating...
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  LeadStatus.NEW,
                  LeadStatus.CONTACTED,
                  LeadStatus.QUALIFIED,
                  LeadStatus.PROPOSAL,
                  LeadStatus.NEGOTIATION,
                  LeadStatus.WON,
                  LeadStatus.LOST,
                ].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(st)}
                    disabled={isUpdatingStatus}
                    className={`px-1.5 py-1 rounded text-[10px] font-data-mono transition-all ${
                      lead.status === st
                        ? "bg-action-red text-white font-semibold"
                        : "bg-surface-panel text-text-muted hover:text-text-primary hover:bg-surface-elevated border border-border-subtle"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Assigned Member */}
            <div className="mt-3 flex items-center justify-between p-2 rounded-lg bg-surface-panel border border-border-subtle">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-surface-elevated flex items-center justify-center text-text-primary font-data-mono text-[10px] border border-border-subtle">
                  {lead.assignedTo?.name ? lead.assignedTo.name[0] : "—"}
                </div>
                <div className="flex flex-col">
                  <span className="font-body-sm text-xs text-text-primary font-medium">
                    {lead.assignedTo?.name || "Unassigned"}
                  </span>
                  <span className="font-body-sm text-[10px] text-text-muted">Account Owner</span>
                </div>
              </div>
            </div>
          </div>

          {/* Custom Fields & Notes Drawer */}
          <div className="rounded-xl bg-surface-card p-4 border border-border-subtle shadow-sm">
            <div className="flex items-center justify-between border-b border-border-subtle pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWorkspaceTab("FIELDS")}
                  className={`text-xs font-semibold pb-1 border-b-2 transition-colors ${
                    workspaceTab === "FIELDS"
                      ? "border-action-red text-text-primary"
                      : "border-transparent text-text-muted hover:text-text-secondary"
                  }`}
                >
                  Custom Fields ({customFieldEntries.length})
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceTab("NOTES")}
                  className={`text-xs font-semibold pb-1 border-b-2 transition-colors ${
                    workspaceTab === "NOTES"
                      ? "border-action-red text-text-primary"
                      : "border-transparent text-text-muted hover:text-text-secondary"
                  }`}
                >
                  Notes
                </button>
              </div>
            </div>

            {workspaceTab === "FIELDS" ? (
              <div className="pt-3 space-y-2">
                {customFieldEntries.length > 5 && (
                  <input
                    type="text"
                    value={fieldSearch}
                    onChange={(e) => setFieldSearch(e.target.value)}
                    placeholder="Search custom fields..."
                    className="w-full h-8 px-2.5 rounded bg-surface-panel text-xs text-text-primary placeholder:text-text-muted border border-border-subtle focus:outline-none"
                  />
                )}
                <div className="max-h-56 overflow-y-auto space-y-1 pr-1 font-data-mono text-xs">
                  {customFieldEntries.length === 0 ? (
                    <p className="text-[11px] text-text-muted py-2">No custom fields recorded.</p>
                  ) : (
                    customFieldEntries.map(([k, v]) => (
                      <div
                        key={k}
                        className="flex items-start justify-between py-1 px-2 rounded bg-surface-panel border border-border-subtle gap-2"
                      >
                        <span className="text-text-muted text-[11px] uppercase truncate">{k}:</span>
                        <span className="text-text-primary text-[11px] text-right truncate">
                          {String(v)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="pt-3">
                <p className="font-body-md text-xs text-text-secondary whitespace-pre-wrap">
                  {lead.notes || "No notes recorded for this lead."}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Omnichannel 2-Way Conversation Center (7 cols) */}
        <section className="lg:col-span-7 bg-surface-card rounded-xl border border-border-subtle shadow-sm overflow-hidden min-h-[640px]">
          <LeadConversationCenter lead={lead} initialMessages={lead.messages || []} />
        </section>
      </div>

      {/* Convert Modal */}
      {isConvertModalOpen && (
        <HeroConfirmModal
          isOpen={true}
          title="Convert Lead to Client"
          description={`Convert ${lead.firstName} ${lead.lastName || ""} (${lead.companyName || "Independent"}) into a permanent Client account with linked projects and ledger history?`}
          confirmText={isConverting ? "Converting..." : "Convert Lead"}
          isDanger={false}
          isLoading={isConverting}
          onConfirm={executeConvert}
          onClose={() => setIsConvertModalOpen(false)}
        />
      )}

      {/* Archive Modal */}
      {isArchiveModalOpen && (
        <HeroConfirmModal
          isOpen={true}
          title="Archive Lead"
          description={`Are you sure you want to archive "${lead.firstName} ${lead.lastName || ""}"? Non-destructive policy applies; records remain in audit storage.`}
          confirmText={isArchiving ? "Archiving..." : "Archive Lead"}
          isDanger={true}
          isLoading={isArchiving}
          onConfirm={executeArchive}
          onClose={() => setIsArchiveModalOpen(false)}
        />
      )}
    </div>
  );
}
