"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { updateLeadStatus, deleteLead, convertLeadToClient } from "@/actions/leads/lead.actions";
import { LeadStatus } from "@prisma/client";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import HeroSelect from "@/app/components/ui/HeroSelect";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import LeadConversationCenter from "./LeadConversationCenter";
import { getLeadTargetContacts } from "@/lib/leads/contact-parser";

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

// Core linear pipeline progression stages for quick 1-click updates
const CORE_PIPELINE_STAGES = [
  { status: LeadStatus.NEW, label: "New" },
  { status: LeadStatus.CONTACTED, label: "Contacted" },
  { status: LeadStatus.QUALIFIED, label: "Qualified" },
  { status: LeadStatus.PROPOSAL, label: "Proposal" },
  { status: LeadStatus.WON, label: "Won" },
];

export default function LeadDetailClient({ lead, userRole }: { lead: any; userRole: string }) {
  const router = useRouter();
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);

  // Active workspace tab state
  const [workspaceTab, setWorkspaceTab] = useState<"CONVERSATION" | "CUSTOM_FIELDS" | "NOTES">("CONVERSATION");
  const [fieldSearch, setFieldSearch] = useState("");

  const contacts = getLeadTargetContacts(lead);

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
    return key.toLowerCase().includes(query) || String(val).toLowerCase().includes(query);
  });

  const handleStatusChange = async (val: any) => {
    const newStatus = (typeof val === "string" ? val : val?.target?.value) as LeadStatus;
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

  const handleConvert = () => {
    setIsConvertModalOpen(true);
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

  const handleDelete = () => {
    setIsArchiveModalOpen(true);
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

  // Find pipeline step index for visual progression
  const currentPipelineIdx = CORE_PIPELINE_STAGES.findIndex((s) => s.status === lead.status);

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full space-y-6">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE HEADER BAR                                                   */}
      {/* ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white/[0.02] border border-white/5 rounded-2xl p-5 md:p-6 backdrop-blur-sm">
        <div className="flex items-start gap-4">
          {/* Lead Monogram / Avatar */}
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-white/10 to-white/5 border border-white/15 flex items-center justify-center text-white font-black text-xl shrink-0 shadow-inner font-clash">
            {lead.firstName?.[0]?.toUpperCase() || "L"}
          </div>

          <div className="space-y-1">
            {/* Category Breadcrumb */}
            <div className="flex items-center gap-2 text-xs">
              <Link
                href={`/dashboard/leads/categories/${lead.categoryId}`}
                className="text-white/40 hover:text-white transition-colors flex items-center gap-1 font-sora"
              >
                <span>Leads</span>
                <span className="text-white/20">/</span>
                <span
                  className="font-bold uppercase tracking-wider"
                  style={{ color: lead.category?.color || "#fff" }}
                >
                  {lead.category?.name || "Uncategorized"}
                </span>
              </Link>
            </div>

            {/* Lead Name & Status Chip */}
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl md:text-3xl font-black text-white uppercase tracking-wider font-clash">
                {lead.firstName} {lead.lastName || ""}
              </h1>
              <HeroChip color={leadStatusColorMap[lead.status] || "default"} variant="soft">
                {lead.status}
              </HeroChip>
            </div>

            {/* Quick Context Strip */}
            <p className="text-white/50 text-xs font-sora flex items-center gap-3 flex-wrap">
              <span>🏢 {lead.companyName || "No Company"}</span>
              {lead.designation && <span>• 💼 {lead.designation}</span>}
              {lead.city && <span>• 📍 {lead.city}</span>}
              <span className="text-white/30">• Added {new Date(lead.createdAt).toLocaleDateString()}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons Cluster */}
        <div className="flex items-center gap-2.5 flex-wrap self-start lg:self-center">
          {!lead.convertedToClientId && (
            <button
              onClick={handleConvert}
              disabled={isConverting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-50 font-sora"
            >
              {isConverting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  Convert to Client
                </>
              )}
            </button>
          )}

          <Link
            href={`/dashboard/leads/${lead.id}/edit`}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-white/10 flex items-center gap-1.5 font-sora"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            Edit
          </Link>

          <button
            onClick={handleDelete}
            disabled={isArchiving}
            className="px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-red-500/20 disabled:opacity-50 flex items-center gap-1.5 font-sora"
            title="Archive Lead"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Archive
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. INTERACTIVE PIPELINE STAGE STEPPER                                     */}
      {/* ========================================================================= */}
      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 shadow-sm backdrop-blur-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Linear Clickable Pipeline Steps */}
          <div className="flex items-center gap-1 sm:gap-2 flex-1 overflow-x-auto pb-1 md:pb-0">
            {CORE_PIPELINE_STAGES.map((stage, idx) => {
              const isCurrent = lead.status === stage.status;
              const isPassed = currentPipelineIdx > -1 && currentPipelineIdx > idx;

              return (
                <button
                  key={stage.status}
                  onClick={() => handleStatusChange(stage.status)}
                  disabled={isUpdatingStatus}
                  className={`flex-1 min-w-[95px] py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                    isCurrent
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30 ring-1 ring-blue-400"
                      : isPassed
                      ? "bg-white/10 text-white/80 hover:bg-white/15"
                      : "bg-white/[0.02] text-white/30 hover:bg-white/5 hover:text-white/60"
                  }`}
                >
                  {isPassed && <span className="text-emerald-400 text-xs">✓</span>}
                  <span>{stage.label}</span>
                </button>
              );
            })}
          </div>

          {/* Full Stage Dropdown selector (with Won, Lost, Archived) */}
          <div className="flex items-center gap-3 shrink-0">
            {isUpdatingStatus && (
              <span className="text-[11px] text-amber-400 font-mono flex items-center gap-1.5 font-sora">
                <span className="w-2.5 h-2.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                Saving...
              </span>
            )}
            <div className="w-40">
              <HeroSelect
                value={lead.status}
                onChange={handleStatusChange}
                isDisabled={isUpdatingStatus}
                options={Object.values(LeadStatus).map((status) => ({
                  value: status,
                  label: status,
                }))}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. TWO-PANE BALANCED WORKSPACE                                            */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ----------------------------------------------------------------------- */}
        {/* LEFT PANE (lg:col-span-8) - ACTION & ENGAGEMENT HUB                     */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-8 space-y-6">
          {/* Quick KPI Strip */}
          <div className="grid grid-cols-3 gap-3 md:gap-4">
            {/* Score */}
            <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest font-clash">
                  Intent Score
                </p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-black text-white font-mono">{lead.score}</span>
                  <span className="text-xs text-white/30 font-mono">/100</span>
                </div>
              </div>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${
                  lead.score >= 50
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    : lead.score > 0
                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                    : "bg-white/5 text-white/40 border border-white/10"
                }`}
              >
                ⚡
              </div>
            </div>

            {/* Priority */}
            <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest font-clash">
                  Priority
                </p>
                <p className="text-sm font-bold text-white uppercase mt-2 font-clash">
                  {lead.priority}
                </p>
              </div>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold ${
                  lead.priority === "HIGH"
                    ? "bg-red-500/20 text-red-400 border border-red-500/30"
                    : lead.priority === "MEDIUM"
                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                }`}
              >
                🎯
              </div>
            </div>

            {/* Estimated Value */}
            <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest font-clash">
                  Est. Deal Value
                </p>
                <p className="text-sm font-bold text-white mt-2 font-mono">
                  {lead.estimatedValue ? `₹${Number(lead.estimatedValue).toLocaleString()}` : "Not Set"}
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-sm text-white/50">
                💼
              </div>
            </div>
          </div>

          {/* Workspace Tabs Header */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-white/[0.03] border-b border-white/5 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWorkspaceTab("CONVERSATION")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all font-sora ${
                    workspaceTab === "CONVERSATION"
                      ? "bg-white/10 text-white shadow-sm ring-1 ring-white/20"
                      : "text-white/40 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span>💬</span>
                  <span>Outreach & Live Chat</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/10 text-white/70 font-mono">
                    {lead.messages?.length || 0}
                  </span>
                </button>

                {Object.keys(customFieldsObj).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab("CUSTOM_FIELDS")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all font-sora ${
                      workspaceTab === "CUSTOM_FIELDS"
                        ? "bg-white/10 text-white shadow-sm ring-1 ring-white/20"
                        : "text-white/40 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <span>📊</span>
                    <span>CSV Data</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/10 text-white/70 font-mono">
                      {Object.keys(customFieldsObj).length}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setWorkspaceTab("NOTES")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all font-sora ${
                    workspaceTab === "NOTES"
                      ? "bg-white/10 text-white shadow-sm ring-1 ring-white/20"
                      : "text-white/40 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span>📝</span>
                  <span>Internal Notes</span>
                  {lead.notes && (
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                  )}
                </button>
              </div>
            </div>

            {/* TAB CONTENT 1: CONVERSATION HUB */}
            {workspaceTab === "CONVERSATION" && (
              <div>
                <LeadConversationCenter lead={lead} initialMessages={lead.messages || []} />
              </div>
            )}

            {/* TAB CONTENT 2: CSV DYNAMIC FIELDS */}
            {workspaceTab === "CUSTOM_FIELDS" && (
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-sm">
                    <input
                      type="text"
                      value={fieldSearch}
                      onChange={(e) => setFieldSearch(e.target.value)}
                      placeholder="Search CSV columns..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs font-sora focus:outline-none focus:border-blue-500/50 placeholder-white/30"
                    />
                    {fieldSearch && (
                      <button
                        onClick={() => setFieldSearch("")}
                        className="absolute right-3 top-2 text-white/40 hover:text-white text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <span className="text-white/40 text-xs font-sora">
                    Showing {customFieldEntries.length} of {Object.keys(customFieldsObj).length} fields
                  </span>
                </div>

                {customFieldEntries.length === 0 ? (
                  <div className="py-12 text-center text-white/40 font-sora text-sm">
                    No custom fields match &quot;{fieldSearch}&quot;.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
                    {customFieldEntries.map(([key, value]) => (
                      <div
                        key={key}
                        className="bg-white/[0.03] border border-white/5 hover:border-white/10 rounded-xl p-3.5 transition-colors group"
                      >
                        <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider truncate mb-1">
                          {key}
                        </p>
                        <p className="text-xs text-white/90 font-sora leading-relaxed break-words font-medium">
                          {String(value) || "-"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT 3: NOTES */}
            {workspaceTab === "NOTES" && (
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-white/5">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider font-clash">
                    Lead History & Account Notes
                  </h3>
                  <Link
                    href={`/dashboard/leads/${lead.id}/edit`}
                    className="text-xs text-blue-400 hover:text-blue-300 font-sora font-semibold flex items-center gap-1"
                  >
                    <span>✏️ Edit Notes</span>
                  </Link>
                </div>

                {lead.notes ? (
                  <div className="p-4 bg-white/[0.03] border border-white/5 rounded-xl">
                    <p className="text-white/80 text-sm font-sora leading-relaxed whitespace-pre-wrap">
                      {lead.notes}
                    </p>
                  </div>
                ) : (
                  <div className="py-12 text-center border border-dashed border-white/10 rounded-xl p-8">
                    <p className="text-white/30 text-sm font-sora">No notes written for this lead yet.</p>
                    <Link
                      href={`/dashboard/leads/${lead.id}/edit`}
                      className="inline-block mt-3 px-4 py-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-white/10 font-sora"
                    >
                      + Add First Note
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* RIGHT PANE (lg:col-span-4) - INTELLIGENCE & TIMELINE                     */}
        {/* ----------------------------------------------------------------------- */}
        <div className="lg:col-span-4 space-y-6">
          {/* Smart Contact Card */}
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="text-xs font-bold text-white uppercase tracking-wider font-clash flex items-center gap-2">
                <span>📇</span> Contact Details
              </h2>
              {(contacts.alternateEmails.length > 0 || contacts.landlines.length > 0) && (
                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-bold font-sora">
                  Multi-Contact
                </span>
              )}
            </div>

            {/* WhatsApp Mobile */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider font-clash">
                  WhatsApp Mobile
                </span>
                {contacts.whatsAppJid && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold flex items-center gap-1 font-sora">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    WA Ready
                  </span>
                )}
              </div>
              <div className="p-3 bg-white/[0.03] border border-white/5 rounded-xl flex items-center justify-between">
                <span className="text-white text-sm font-mono font-medium">
                  {contacts.displayPhone || lead.phone || "No Phone"}
                </span>
                {contacts.whatsAppJid && (
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab("CONVERSATION")}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 font-bold font-sora"
                    title="Open WhatsApp Chat in workspace"
                  >
                    Open Chat 💬
                  </button>
                )}
              </div>

              {/* Landlines if any */}
              {contacts.landlines.length > 0 && (
                <div className="space-y-1 pt-1">
                  {contacts.landlines.map((landline) => (
                    <div
                      key={landline}
                      className="flex items-center justify-between text-xs px-3 py-1.5 bg-white/[0.02] border border-white/5 rounded-lg text-white/60"
                    >
                      <span className="text-[10px] text-white/40 uppercase font-bold">Landline</span>
                      <span className="font-mono text-white/80">{landline}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider font-clash">
                  Primary Email
                </span>
                {contacts.alternateEmails.length > 0 && (
                  <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold font-sora">
                    +{contacts.alternateEmails.length} Alt
                  </span>
                )}
              </div>
              <div className="p-3 bg-white/[0.03] border border-white/5 rounded-xl flex items-center justify-between">
                {contacts.primaryEmail ? (
                  <a
                    href={`mailto:${contacts.primaryEmail}`}
                    className="text-white hover:text-blue-400 transition-colors text-xs font-medium font-sora truncate max-w-[200px]"
                  >
                    {contacts.primaryEmail}
                  </a>
                ) : (
                  <span className="text-white/30 text-xs font-sora">No Email Provided</span>
                )}
                {contacts.primaryEmail && (
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab("CONVERSATION")}
                    className="text-[11px] text-blue-400 hover:text-blue-300 font-bold font-sora shrink-0"
                    title="Compose Email in workspace"
                  >
                    Compose ✉️
                  </button>
                )}
              </div>

              {/* Alternate Emails if any */}
              {contacts.alternateEmails.length > 0 && (
                <div className="space-y-1 pt-1">
                  {contacts.alternateEmails.map((alt) => (
                    <div
                      key={alt}
                      className="flex items-center justify-between text-xs px-3 py-1.5 bg-white/[0.02] border border-white/5 rounded-lg text-white/60"
                    >
                      <span className="text-[10px] text-white/40 uppercase font-bold">Alt</span>
                      <a href={`mailto:${alt}`} className="font-sora text-white/80 hover:text-white truncate max-w-[220px]">
                        {alt}
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Meta tags: Source & Assignee */}
            <div className="pt-2 border-t border-white/5 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[10px] font-bold text-white/40 uppercase font-clash">Source</p>
                <p className="text-white font-sora font-medium mt-0.5">{lead.source}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-white/40 uppercase font-clash">Assigned To</p>
                <p className="text-white font-sora font-medium mt-0.5">
                  {lead.assignedTo?.name || "Unassigned"}
                </p>
              </div>
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col max-h-[500px]">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
              <h2 className="text-xs font-bold text-white uppercase tracking-wider font-clash flex items-center gap-2">
                <span>⏱️</span> Activity Timeline
              </h2>
              <span className="text-[10px] text-white/40 font-mono">
                {lead.activities?.length || 0} events
              </span>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-4 pt-3">
              {lead.activities && lead.activities.length > 0 ? (
                lead.activities.map((activity: any) => {
                  const isEmail = activity.type?.includes("EMAIL");
                  const isWa = activity.type?.includes("WHATSAPP");

                  return (
                    <div key={activity.id} className="relative pl-5 border-l border-white/10 pb-1">
                      <div
                        className={`absolute w-2.5 h-2.5 rounded-full -left-[5.5px] top-1 ${
                          isEmail
                            ? "bg-blue-400"
                            : isWa
                            ? "bg-emerald-400"
                            : "bg-red-500"
                        }`}
                      />
                      <p className="text-[10px] font-mono text-white/40 mb-0.5">
                        {new Date(activity.createdAt).toLocaleString([], {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </p>
                      <p className="text-white text-xs font-bold font-clash">{activity.title}</p>
                      {activity.description && (
                        <p className="text-white/60 text-xs mt-1 font-sora leading-relaxed">
                          {activity.description}
                        </p>
                      )}
                      {activity.performedBy && (
                        <p className="text-white/30 text-[10px] uppercase mt-1 font-sora">
                          By {activity.performedBy.name}
                        </p>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="text-white/40 text-xs italic text-center py-8 font-sora">
                  No activity logged yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      <HeroConfirmModal
        isOpen={isConvertModalOpen}
        onClose={() => setIsConvertModalOpen(false)}
        onConfirm={executeConvert}
        title="Convert Lead to Client"
        description={`Are you sure you want to convert ${lead.firstName} ${lead.lastName || ""} into an active Client? This will establish a permanent client profile.`}
        confirmText="Convert to Client"
        isDanger={false}
        isLoading={isConverting}
      />

      <HeroConfirmModal
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
        onConfirm={executeArchive}
        title="Archive Lead"
        description="Are you sure you want to archive this lead? The lead will be removed from active CRM views."
        confirmText="Archive Lead"
        isDanger={true}
        isLoading={isArchiving}
      />
    </div>
  );
}
