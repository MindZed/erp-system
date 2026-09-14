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

export default function LeadDetailClient({ lead, userRole }: { lead: any, userRole: string }) {
  const router = useRouter();
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);

  const handleStatusChange = async (val: any) => {
    const newStatus = (typeof val === "string" ? val : val?.target?.value) as LeadStatus;
    if (!newStatus) return;
    setIsUpdatingStatus(true);
    try {
      await updateLeadStatus(lead.id, newStatus);
      toast.success(`Status updated to ${newStatus}`);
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

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href={`/dashboard/leads/categories/${lead.categoryId}`} className="text-white/40 hover:text-white transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <span className="text-white/20">/</span>
            <span className="text-sm font-bold uppercase tracking-wider" style={{ color: lead.category?.color || "#fff" }}>
              {lead.category?.name || "Uncategorized"}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-black text-white uppercase tracking-wider">{lead.firstName} {lead.lastName}</h1>
            <HeroChip color={leadStatusColorMap[lead.status] || "default"} variant="soft">
              {lead.status}
            </HeroChip>
          </div>
          <p className="text-white/40 text-sm mt-1">{lead.companyName || "No Company"} • {lead.email || lead.phone || "No Contact Info"}</p>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
          {!lead.convertedToClientId && (
            <button
              onClick={handleConvert}
              disabled={isConverting}
              className="px-5 py-2.5 bg-green-500/20 hover:bg-green-500/30 text-green-400 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-green-500/30 flex items-center gap-2 disabled:opacity-50"
            >
              {isConverting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-green-400 border-t-transparent rounded-full animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Convert to Client
                </>
              )}
            </button>
          )}

          <Link href={`/dashboard/leads/${lead.id}/edit`} className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-white/10">
            Edit Lead
          </Link>

          <button 
            onClick={handleDelete}
            disabled={isArchiving}
            className="px-5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-red-500/20 disabled:opacity-50 flex items-center gap-2"
          >
            {isArchiving ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                Archiving...
              </>
            ) : (
              "Archive"
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col - Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Status & Pipeline</h2>
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="flex-1 w-full">
                <label className="text-xs font-bold text-white/60 uppercase mb-2 flex items-center justify-between">
                  <span>Current Status</span>
                  {isUpdatingStatus && (
                    <span className="text-[10px] text-amber-400 font-bold flex items-center gap-1.5 lowercase">
                      <span className="w-2.5 h-2.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                      Saving to database...
                    </span>
                  )}
                </label>
                <HeroSelect 
                  value={lead.status}
                  onChange={handleStatusChange}
                  isDisabled={isUpdatingStatus}
                  options={Object.values(LeadStatus).map(status => ({ value: status, label: status }))}
                />
              </div>
              
              <div className="flex-1 w-full flex items-center justify-center gap-6 p-4 bg-white/5 rounded-xl border border-white/10">
                <div className="text-center">
                  <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Lead Score</p>
                  <p className="text-2xl font-mono text-white mt-1">{lead.score}</p>
                </div>
                <div className="w-px h-8 bg-white/10"></div>
                <div className="text-center">
                  <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Priority</p>
                  <p className="text-sm font-bold text-white uppercase mt-2">{lead.priority}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Details with Smart Multi-Contact Support */}
          {(() => {
            const contacts = getLeadTargetContacts(lead);
            return (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2 flex items-center justify-between">
                  <span>Contact Details</span>
                  {(contacts.alternateEmails.length > 0 || contacts.landlines.length > 0) && (
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-bold">
                      Multi-Contact Resolved
                    </span>
                  )}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-xs font-bold text-white/40 uppercase">Primary Email</p>
                      {contacts.alternateEmails.length > 0 && (
                        <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">
                          +{contacts.alternateEmails.length} Alt
                        </span>
                      )}
                    </div>
                    {contacts.primaryEmail ? (
                      <a
                        href={`mailto:${contacts.primaryEmail}`}
                        className="text-white hover:text-blue-400 transition-colors text-sm font-medium underline underline-offset-4"
                      >
                        {contacts.primaryEmail}
                      </a>
                    ) : (
                      <p className="text-white/40 text-sm">-</p>
                    )}
                    {contacts.alternateEmails.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {contacts.alternateEmails.map((alt) => (
                          <div key={alt} className="flex items-center gap-1.5 text-xs text-white/50">
                            <span className="text-white/30 text-[10px] uppercase font-bold bg-white/5 px-1.5 py-0.5 rounded">Alt</span>
                            <a href={`mailto:${alt}`} className="hover:text-white transition-colors truncate">
                              {alt}
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-xs font-bold text-white/40 uppercase">WhatsApp Mobile</p>
                      {contacts.whatsAppJid && (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          WA Ready
                        </span>
                      )}
                    </div>
                    <p className="text-white text-sm font-mono font-medium">
                      {contacts.displayPhone || lead.phone || "-"}
                    </p>
                    {contacts.landlines.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {contacts.landlines.map((landline) => (
                          <div key={landline} className="flex items-center gap-1.5 text-xs text-white/50">
                            <span className="text-white/30 text-[10px] uppercase font-bold bg-white/10 px-1.5 py-0.5 rounded">
                              Landline
                            </span>
                            <span className="font-mono">{landline}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-bold text-white/40 uppercase mb-1">Source</p>
                    <p className="text-white text-sm">{lead.source}</p>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-white/40 uppercase mb-1">Assigned To</p>
                    <p className="text-white text-sm">{lead.assignedTo?.name || "Unassigned"}</p>
                  </div>
                </div>
              </div>
            );
          })()}
          
          {/* Dynamic Custom Fields from CSV */}
          {(() => {
            let customFieldsObj: Record<string, any> = {};
            try {
              if (lead.customFields) {
                customFieldsObj = JSON.parse(lead.customFields);
              }
            } catch {}

            if (Object.keys(customFieldsObj).length === 0) return null;

            return (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2 flex items-center gap-2">
                  <span>📊</span> Dynamic Data (CSV Columns)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(customFieldsObj).map(([key, value]) => (
                    <div key={key} className="bg-white/[0.03] border border-white/5 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-white/40 uppercase tracking-wider truncate mb-1">
                        {key}
                      </p>
                      <p className="text-xs text-white font-medium break-words">
                        {String(value) || "-"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* 2-Way Chat & Outreach Center (WhatsApp + Email) */}
          <LeadConversationCenter lead={lead} initialMessages={lead.messages || []} />

          {lead.notes && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Notes</h2>
              <p className="text-white/70 text-sm whitespace-pre-wrap">{lead.notes}</p>
            </div>
          )}
        </div>

        {/* Right Col - Activity Timeline */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col h-[600px]">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2 shrink-0">Activity Timeline</h2>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-6">
            {lead.activities.length > 0 ? (
              lead.activities.map((activity: any) => (
                <div key={activity.id} className="relative pl-6 border-l border-white/10">
                  <div className="absolute w-3 h-3 bg-red-500 rounded-full -left-[6.5px] top-1"></div>
                  <p className="text-xs font-bold text-white/40 mb-1">
                    {new Date(activity.createdAt).toLocaleString()}
                  </p>
                  <p className="text-white text-sm font-bold">{activity.title}</p>
                  {activity.description && (
                    <p className="text-white/60 text-xs mt-1">{activity.description}</p>
                  )}
                  {activity.performedBy && (
                    <p className="text-white/30 text-[10px] uppercase mt-2">By {activity.performedBy.name}</p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-white/40 text-sm italic text-center mt-10">No activities recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      <HeroConfirmModal
        isOpen={isConvertModalOpen}
        onClose={() => setIsConvertModalOpen(false)}
        onConfirm={executeConvert}
        title="Convert Lead to Client"
        description={`Are you sure you want to convert ${lead.firstName} ${lead.lastName || ""} into an active Client? This will establish a permanent client record.`}
        confirmText="Convert to Client"
        isDanger={false}
        isLoading={isConverting}
      />

      <HeroConfirmModal
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
        onConfirm={executeArchive}
        title="Archive Lead"
        description="Are you sure you want to archive this lead? The lead will be removed from active views."
        confirmText="Archive Lead"
        isDanger={true}
        isLoading={isArchiving}
      />
    </div>
  );
}
