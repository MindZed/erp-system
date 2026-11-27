"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { CampaignStatus, CampaignType } from "@prisma/client";
import {
  createCampaign,
  updateCampaignStatus,
  deleteCampaign,
  runDueCampaignStepsNow,
  enrollCategoryInCampaign,
  addCampaignStep,
} from "@/actions/leads/campaign.actions";
import HeroSelect from "@/app/components/ui/HeroSelect";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";

export default function CampaignsClient({
  campaigns,
  categories,
  outreachStats,
}: {
  campaigns: any[];
  categories: any[];
  outreachStats?: {
    whatsapp: { count: number; limit: number; remaining: number };
    email: { count: number; limit: number; remaining: number };
  };
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<CampaignType>(CampaignType.MULTI_CHANNEL);
  const [categoryId, setCategoryId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRunningDrip, setIsRunningDrip] = useState(false);
  const [stepModalCampaign, setStepModalCampaign] = useState<any | null>(null);
  const [stepChannel, setStepChannel] = useState<"EMAIL" | "WHATSAPP">("EMAIL");
  const [stepDelayDays, setStepDelayDays] = useState("2");
  const [stepSubject, setStepSubject] = useState("");
  const [stepBody, setStepBody] = useState("");
  const [isSavingStep, setIsSavingStep] = useState(false);

  const handleRunDueOutreach = async () => {
    setIsRunningDrip(true);
    try {
      const summary = await runDueCampaignStepsNow();
      toast.success(
        `Outreach run complete: ${summary.sent} sent, ${summary.completed} completed (${summary.skippedQuota} capped)`
      );
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to execute campaign steps");
    } finally {
      setIsRunningDrip(false);
    }
  };

  const handleEnrollCategory = async (campId: string) => {
    try {
      const res = await enrollCategoryInCampaign(campId);
      toast.success(`Enrolled ${res.enrolled} eligible lead(s) into sequence.`);
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to enroll leads");
    }
  };

  const handleAddStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepModalCampaign || !stepBody.trim()) {
      toast.error("Please enter step message body.");
      return;
    }
    setIsSavingStep(true);
    try {
      await addCampaignStep({
        campaignId: stepModalCampaign.id,
        channel: stepChannel,
        delayDays: Number(stepDelayDays || 0),
        subject: stepChannel === "EMAIL" ? stepSubject : undefined,
        body: stepBody,
      });
      toast.success("Campaign step appended!");
      setStepModalCampaign(null);
      setStepSubject("");
      setStepBody("");
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to add campaign step");
    } finally {
      setIsSavingStep(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please provide a campaign name");
      return;
    }

    setIsSubmitting(true);
    try {
      await createCampaign({
        name: name.trim(),
        description: description.trim() || undefined,
        type,
        categoryId: categoryId || undefined,
      });
      toast.success("Campaign created successfully!");
      setIsModalOpen(false);
      setName("");
      setDescription("");
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to create campaign");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: CampaignStatus) => {
    const nextStatus =
      currentStatus === CampaignStatus.ACTIVE
        ? CampaignStatus.PAUSED
        : CampaignStatus.ACTIVE;

    try {
      await updateCampaignStatus(id, nextStatus);
      toast.success(`Campaign ${nextStatus.toLowerCase()}`);
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to update campaign status");
    }
  };

  const handleDelete = (id: string, name: string) => {
    setCampaignToDelete({ id, name });
  };

  const executeDeleteCampaign = async () => {
    if (!campaignToDelete) return;
    setIsDeleting(true);
    try {
      await deleteCampaign(campaignToDelete.id);
      toast.success("Campaign deleted");
      setCampaignToDelete(null);
      startTransition(() => {
        router.refresh();
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to delete campaign");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full relative">
      {/* Top Syncing Loader */}
      {isPending && (
        <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
          <div className="h-[2px] bg-[#ef4444] shadow-[0_1px_8px_rgba(239,68,68,0.7)] animate-pulse" />
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2 text-white/40 text-xs font-bold uppercase tracking-wider">
            <Link href="/dashboard/leads" className="hover:text-white transition-colors">
              Lead Management
            </Link>
            <span>/</span>
            <span className="text-red-500 font-black">Campaigns</span>
          </div>
          <h1 className="text-2xl font-black text-white uppercase tracking-wider">
            Outreach Campaigns
          </h1>
          <p className="text-white/40 text-sm mt-1">
            Cold Outreach Sequences (Resend Email API & WhatsApp) with daily safety limits (≤ 20/day).
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleRunDueOutreach}
            disabled={isRunningDrip}
            className="px-4 py-2.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-emerald-500/30 disabled:opacity-50"
          >
            {isRunningDrip ? "Running Drip..." : "⚡ Run Due Outreach"}
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/25 flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            + New Campaign
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <span className="text-white/40 text-[10px] font-black uppercase tracking-wider">Total Campaigns</span>
          <p className="text-2xl font-mono text-white mt-1">{campaigns.length}</p>
          <span className="text-white/30 text-xs mt-1 block">Created outreach sequences</span>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <span className="text-white/40 text-[10px] font-black uppercase tracking-wider">Active Campaigns</span>
          <p className="text-2xl font-mono text-green-400 mt-1">
            {campaigns.filter((c) => c.status === CampaignStatus.ACTIVE).length}
          </p>
          <span className="text-white/30 text-xs mt-1 block">Currently running</span>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-white/40 text-[10px] font-black uppercase tracking-wider">WhatsApp Daily Cap</span>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              Safe Limit
            </span>
          </div>
          <p className="text-2xl font-mono text-white mt-1">
            {outreachStats?.whatsapp?.count ?? 0}{" "}
            <span className="text-white/40 text-base">
              / {outreachStats?.whatsapp?.limit ?? 20} msgs/day
            </span>
          </p>
          <span className="text-white/30 text-xs mt-1 block">
            {outreachStats?.whatsapp?.remaining ?? 20} slots remaining today
          </span>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-white/40 text-[10px] font-black uppercase tracking-wider">Resend Email API</span>
            <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
              Active
            </span>
          </div>
          <p className="text-2xl font-mono text-white mt-1">
            {outreachStats?.email?.count ?? 0}{" "}
            <span className="text-white/40 text-base">
              / {outreachStats?.email?.limit ?? 20} emails/day
            </span>
          </p>
          <span className="text-white/30 text-xs mt-1 block">
            {outreachStats?.email?.remaining ?? 20} slots remaining today
          </span>
        </div>
      </div>

      {/* Campaigns Table or Empty State */}
      {campaigns.length > 0 ? (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-white/40 text-[10px] font-black uppercase tracking-widest border-b border-white/10">
                  <th className="p-4">Campaign</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Leads</th>
                  <th className="p-4">Delivery Stats</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((camp) => {
                  const targetCat = categories.find((c) => c.id === camp.categoryId);
                  return (
                    <tr key={camp.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <p className="text-white font-bold text-sm">{camp.name}</p>
                        <p className="text-white/40 text-xs mt-0.5">
                          {targetCat ? `Target: ${targetCat.name}` : camp.description || "All Verticals"} &bull; {camp.steps?.length || 0} step(s)
                        </p>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-300 border border-red-500/20">
                          {camp.type}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                            camp.status === CampaignStatus.ACTIVE
                              ? "bg-green-500/10 text-green-400 border-green-500/20"
                              : camp.status === CampaignStatus.PAUSED
                              ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                              : "bg-white/10 text-white/60 border-white/20"
                          }`}
                        >
                          {camp.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="font-mono text-white text-sm">
                          {camp._count?.campaignLeads || 0}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3 text-xs text-white/50">
                          <span>Sent: <strong className="text-white">{camp.totalSent}</strong></span>
                          <span>Replied: <strong className="text-emerald-400">{camp.totalReplied}</strong></span>
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setStepModalCampaign(camp)}
                            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/80 text-xs font-semibold rounded-lg transition-all border border-white/10"
                          >
                            + Step
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEnrollCategory(camp.id)}
                            className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-xs font-semibold rounded-lg transition-all border border-blue-500/20"
                          >
                            Enroll
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(camp.id, camp.status)}
                            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-lg transition-all border border-white/10"
                          >
                            {camp.status === CampaignStatus.ACTIVE ? "Pause" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(camp.id, camp.name)}
                            className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-lg transition-all border border-red-500/20"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-12 text-center max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-white font-bold text-lg mb-1">No Outreach Campaigns Yet</h3>
          <p className="text-white/40 text-sm mb-6">
            Create automated outreach campaigns to send cold emails via Resend and WhatsApp messages directly to enrolled leads with safe daily limits (≤ 20/day).
          </p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/25"
          >
            + Create First Campaign
          </button>
        </div>
      )}

      {/* New Campaign Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-[#111111] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl z-10 my-8"
            >
              {/* Red top accent bar */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />

              <div className="flex items-start justify-between pb-4 border-b border-white/10 mb-6">
                <div>
                  <h2 className="text-xl font-black text-white uppercase tracking-wider">
                    Create Campaign
                  </h2>
                  <p className="text-white/40 text-xs mt-1">
                    Set up an automated cold outreach campaign.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white flex items-center justify-center transition-all"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                    Campaign Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Delhi Cafes Q3 Outreach"
                    className="w-full bg-[#181818] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-red-500/50"
                  />
                </div>

                <div>
                  <HeroSelect
                    label="Channel Type"
                    value={type}
                    onChange={(val: any) => setType((typeof val === "string" ? val : val?.target?.value) as CampaignType)}
                    options={[
                      { value: CampaignType.MULTI_CHANNEL, label: "Multi-Channel (Resend Email + WhatsApp)" },
                      { value: CampaignType.EMAIL, label: "Email Only (Resend API - Max 20/day)" },
                      { value: CampaignType.WHATSAPP, label: "WhatsApp Only (Baileys - Max 20/day)" },
                    ]}
                  />
                </div>

                <div>
                  <HeroSelect
                    label="Target Vertical (Optional)"
                    placeholder="All Categories / Open"
                    value={categoryId}
                    onChange={(val: any) => setCategoryId(typeof val === "string" ? val : val?.target?.value)}
                    options={[
                      { value: "", label: "All Categories / Open" },
                      ...categories.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Targeting restaurant owners with personalized web design offer"
                    className="w-full bg-[#181818] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-red-500/50 resize-none"
                  />
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/25 disabled:opacity-50"
                  >
                    {isSubmitting ? "Creating..." : "Create Campaign"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Campaign Step Modal */}
      {stepModalCampaign && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setStepModalCampaign(null)}
        >
          <div
            className="w-full max-w-lg bg-[#121212] border border-white/15 rounded-3xl p-6 md:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-black uppercase tracking-wider text-white">
                  Add Sequence Step
                </h3>
                <p className="text-xs text-white/50 mt-1">
                  {stepModalCampaign.name} &bull; Step {(stepModalCampaign.steps?.length || 0) + 1}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStepModalCampaign(null)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddStep} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <HeroSelect
                    label="Channel"
                    value={stepChannel}
                    onChange={(val: any) => setStepChannel((typeof val === "string" ? val : "EMAIL") as "EMAIL" | "WHATSAPP")}
                    options={[
                      { value: "EMAIL", label: "Resend Email" },
                      { value: "WHATSAPP", label: "WhatsApp" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                    Delay Days Before Next
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stepDelayDays}
                    onChange={(e) => setStepDelayDays(e.target.value)}
                    className="w-full bg-[#181818] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-red-500/50"
                  />
                </div>
              </div>

              {stepChannel === "EMAIL" && (
                <div>
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    value={stepSubject}
                    onChange={(e) => setStepSubject(e.target.value)}
                    placeholder="Quick note for {{companyName}}"
                    className="w-full bg-[#181818] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-red-500/50"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                  Message Template (supports {"{{firstName}}"}, {"{{companyName}}"})
                </label>
                <textarea
                  rows={4}
                  required
                  value={stepBody}
                  onChange={(e) => setStepBody(e.target.value)}
                  placeholder="Hi {{firstName}}, reaching out from MindZed regarding {{companyName}}..."
                  className="w-full bg-[#181818] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-red-500/50 resize-none"
                />
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setStepModalCampaign(null)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/70 text-xs font-bold uppercase rounded-xl border border-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingStep}
                  className="px-5 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-black uppercase rounded-xl disabled:opacity-50"
                >
                  {isSavingStep ? "Saving..." : "Save Step"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <HeroConfirmModal
        isOpen={!!campaignToDelete}
        onClose={() => setCampaignToDelete(null)}
        onConfirm={executeDeleteCampaign}
        title="Delete Campaign"
        description={`Are you sure you want to delete campaign "${campaignToDelete?.name}"? All pending message schedules for this campaign will be permanently cancelled.`}
        confirmText="Delete Campaign"
        isDanger={true}
        isLoading={isDeleting}
      />
    </div>
  );
}
