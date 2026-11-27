"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

  const waCount = outreachStats?.whatsapp?.count ?? 0;
  const waLimit = outreachStats?.whatsapp?.limit ?? 20;
  const waPct = Math.min(100, Math.round((waCount / waLimit) * 100));

  const emailCount = outreachStats?.email?.count ?? 0;
  const emailLimit = outreachStats?.email?.limit ?? 20;
  const emailPct = Math.min(100, Math.round((emailCount / emailLimit) * 100));

  const activeCount = campaigns.filter((c) => c.status === CampaignStatus.ACTIVE).length;

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16">
      {/* Top Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 font-body-sm text-[11px] text-text-muted mb-1">
            <Link href="/dashboard/leads" className="hover:text-text-primary transition-colors">
              Operations &amp; CRM
            </Link>
            <span>/</span>
            <span className="text-text-primary font-medium">Campaigns</span>
          </div>
          <div className="relative inline-block">
            <h1 className="font-display text-[28px] leading-[34px] font-semibold text-text-primary tracking-tight">
              Outreach Campaigns
            </h1>
            <div className="w-10 h-[3px] bg-primary-container mt-1.5 rounded-full" />
          </div>
          <p className="font-body-md text-xs text-text-secondary mt-1 max-w-2xl">
            Automated multi-channel sequences with enforced daily safety rate caps (&le; 20/day).
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={handleRunDueOutreach}
            disabled={isRunningDrip}
            className="h-9 px-3.5 rounded-lg bg-surface-elevated text-text-secondary hover:text-text-primary hover:bg-surface-card transition-colors flex items-center gap-1.5 text-xs font-medium border border-border-subtle disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px] text-text-muted">
              {isRunningDrip ? "hourglass_empty" : "play_arrow"}
            </span>
            <span>{isRunningDrip ? "Running Drip..." : "Run Due Outreach"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold shadow-sm shadow-action-red/20 transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>New Campaign</span>
          </button>
        </div>
      </div>

      {/* Top Summary Strip */}
      <div className="w-full bg-surface-card rounded-xl border border-border-subtle shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border-subtle">
        {/* Metric 1 */}
        <div className="p-4 flex flex-col justify-between space-y-2 bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Total Campaigns
            </span>
            <span className="material-symbols-outlined text-[18px] text-text-muted">campaign</span>
          </div>
          <div>
            <div className="font-display text-[26px] leading-tight font-semibold text-text-primary">
              {campaigns.length} <span className="text-xs font-normal text-text-muted">Sequences</span>
            </div>
            <div className="flex items-center gap-2 mt-1 font-body-sm text-[11px] text-text-secondary">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                {activeCount} Active
              </span>
              <span className="text-text-muted">•</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
                {campaigns.length - activeCount} Paused
              </span>
            </div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-4 flex flex-col justify-between space-y-2 bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Enrolled Leads
            </span>
            <span className="material-symbols-outlined text-[18px] text-text-muted">groups</span>
          </div>
          <div>
            <div className="font-display text-[26px] leading-tight font-semibold text-text-primary">
              {campaigns.reduce((acc, c) => acc + (c._count?.leads || 0), 0)}{" "}
              <span className="text-xs font-normal text-text-muted">Leads</span>
            </div>
            <div className="flex items-center gap-1 mt-1 font-body-sm text-[11px] text-status-success">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              <span>Sequence cadence active</span>
            </div>
          </div>
        </div>

        {/* Metric 3: WhatsApp Safe Cap */}
        <div className="p-4 flex flex-col justify-between space-y-2 bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              WhatsApp Safe Cap
            </span>
            <span className="px-2 py-0.5 rounded-full bg-status-warning/10 text-status-warning border border-status-warning/20 font-data-mono text-[10px] font-semibold uppercase">
              {waPct}% Cap
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="font-data-mono text-sm font-semibold text-text-primary">
                {waCount} <span className="text-text-muted font-normal text-xs">/ {waLimit} Dispatched</span>
              </span>
              <span className="font-data-mono text-[11px] text-status-warning">
                {outreachStats?.whatsapp?.remaining ?? 20} Rem.
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-panel overflow-hidden border border-border-subtle">
              <div
                className="h-full rounded-full bg-status-warning transition-all"
                style={{ width: `${waPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 4: Email Safe Cap */}
        <div className="p-4 flex flex-col justify-between space-y-2 bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Email Safe Cap
            </span>
            <span className="px-2 py-0.5 rounded-full bg-status-success/10 text-status-success border border-status-success/20 font-data-mono text-[10px] font-semibold uppercase">
              Normal
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="font-data-mono text-sm font-semibold text-text-primary">
                {emailCount} <span className="text-text-muted font-normal text-xs">/ {emailLimit} Dispatched</span>
              </span>
              <span className="font-data-mono text-[11px] text-text-secondary">
                {outreachStats?.email?.remaining ?? 20} Rem.
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-panel overflow-hidden border border-border-subtle">
              <div
                className="h-full rounded-full bg-status-success transition-all"
                style={{ width: `${emailPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Campaigns Table Container */}
      <div className="bg-surface-panel rounded-xl border border-border-subtle overflow-hidden shadow-xl">
        <div className="px-4 py-3 bg-surface-card border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-headline-sm text-sm font-semibold text-text-primary">
              Active Sequences
            </span>
            <span className="px-2 py-0.5 rounded bg-surface-elevated border border-border-subtle font-data-mono text-[11px] text-text-secondary">
              {activeCount} Running
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-body-sm text-xs border-collapse whitespace-nowrap">
            <thead className="bg-surface-card/80 text-text-muted font-body-sm text-[11px] uppercase tracking-wider h-10 select-none border-b border-border-subtle">
              <tr>
                <th className="px-4 font-semibold text-text-secondary">SEQUENCE &amp; TARGET</th>
                <th className="px-4 font-semibold text-text-secondary">TYPE</th>
                <th className="px-4 font-semibold text-text-secondary">STATUS</th>
                <th className="px-4 font-semibold text-text-secondary">STEPS</th>
                <th className="px-4 font-semibold text-text-secondary text-right">ENROLLED</th>
                <th className="px-4 font-semibold text-text-secondary text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-text-secondary">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-text-muted">
                    <span className="material-symbols-outlined text-[32px] text-text-muted mb-1">
                      campaign
                    </span>
                    <p className="text-xs font-medium text-text-primary">No campaigns configured yet.</p>
                  </td>
                </tr>
              ) : (
                campaigns.map((camp) => {
                  const targetCat = categories.find((c) => c.id === camp.categoryId);
                  const isCampActive = camp.status === CampaignStatus.ACTIVE;

                  return (
                    <tr
                      key={camp.id}
                      className="hover:bg-surface-card/60 transition-colors group cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <div className="flex flex-col min-w-0 max-w-sm">
                          <span className="font-headline-sm text-xs font-semibold text-text-primary group-hover:text-action-red transition-colors truncate">
                            {camp.name}
                          </span>
                          <span className="font-body-sm text-[11px] text-text-muted truncate mt-0.5">
                            {targetCat ? `Target: ${targetCat.name}` : camp.description || "All Verticals"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-elevated text-primary font-data-mono text-[10px] uppercase border border-border-subtle">
                          {camp.type}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                            isCampActive
                              ? "bg-status-success/10 text-status-success border border-status-success/20"
                              : "bg-surface-elevated text-text-muted border border-border-subtle"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isCampActive ? "bg-status-success" : "bg-text-muted"
                            }`}
                          />
                          {camp.status}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span className="font-data-mono text-xs text-text-primary font-medium">
                          {camp.steps?.length || 0} step(s)
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right font-data-mono text-xs text-text-primary font-semibold">
                        {camp._count?.leads || 0}
                      </td>

                      <td
                        className="px-4 py-3 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {camp.categoryId && (
                            <button
                              type="button"
                              onClick={() => handleEnrollCategory(camp.id)}
                              className="px-2 py-1 rounded bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary text-[11px] font-medium border border-border-subtle transition-colors"
                              title="Enroll leads in target category"
                            >
                              Enroll Leads
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setStepModalCampaign(camp)}
                            className="px-2 py-1 rounded bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary text-[11px] font-medium border border-border-subtle transition-colors"
                          >
                            + Step
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleStatus(camp.id, camp.status)}
                            className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                              isCampActive
                                ? "bg-status-warning/10 text-status-warning border-status-warning/30 hover:bg-status-warning/20"
                                : "bg-status-success/10 text-status-success border-status-success/30 hover:bg-status-success/20"
                            }`}
                          >
                            {isCampActive ? "Pause" : "Resume"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setCampaignToDelete({ id: camp.id, name: camp.name })}
                            className="p-1 text-text-muted hover:text-status-danger hover:bg-surface-elevated rounded transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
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

      {/* NEW CAMPAIGN MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-surface-panel border border-border-subtle p-6 rounded-2xl shadow-2xl w-full max-w-md">
            <h3 className="font-display text-base font-semibold text-text-primary mb-3">
              New Outreach Campaign
            </h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Campaign Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Q4 FinTech Warm Outreach"
                  className="w-full h-9 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none focus:border-border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Goals, target persona, value proposition..."
                  className="w-full p-2.5 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none focus:border-border-accent resize-none font-body"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Target Vertical (Optional)
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none"
                >
                  <option value="">All Verticals</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-text-muted hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Create Campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD STEP MODAL */}
      {stepModalCampaign && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-surface-panel border border-border-subtle p-6 rounded-2xl shadow-2xl w-full max-w-lg">
            <h3 className="font-display text-base font-semibold text-text-primary mb-1">
              Add Sequence Step to {stepModalCampaign.name}
            </h3>
            <p className="text-xs text-text-muted mb-4 font-body-sm">
              Schedule automated WhatsApp or Email messages with relative day offsets.
            </p>

            <form onSubmit={handleAddStep} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Channel
                  </label>
                  <select
                    value={stepChannel}
                    onChange={(e) => setStepChannel(e.target.value as any)}
                    className="w-full h-9 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none"
                  >
                    <option value="EMAIL">Resend Email</option>
                    <option value="WHATSAPP">WhatsApp Meta API</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Delay (Days from previous)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={stepDelayDays}
                    onChange={(e) => setStepDelayDays(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none font-data-mono"
                  />
                </div>
              </div>

              {stepChannel === "EMAIL" && (
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">
                    Subject Line
                  </label>
                  <input
                    type="text"
                    required
                    value={stepSubject}
                    onChange={(e) => setStepSubject(e.target.value)}
                    placeholder="Quick follow-up regarding..."
                    className="w-full h-9 px-3 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Message Content *
                </label>
                <textarea
                  rows={4}
                  required
                  value={stepBody}
                  onChange={(e) => setStepBody(e.target.value)}
                  placeholder="Hi {{firstName}}, checking in on our previous conversation..."
                  className="w-full p-2.5 rounded-lg bg-surface-card border border-border-subtle text-text-primary text-xs focus:outline-none resize-none font-body"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setStepModalCampaign(null)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-text-muted hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingStep}
                  className="px-4 py-1.5 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {isSavingStep ? "Appending..." : "Append Step"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {campaignToDelete && (
        <HeroConfirmModal
          isOpen={true}
          title="Delete Campaign"
          description={`Are you sure you want to delete campaign "${campaignToDelete.name}"? Scheduled steps for enrolled leads will be cancelled.`}
          confirmText="Delete Campaign"
          isDanger={true}
          isLoading={isDeleting}
          onConfirm={executeDeleteCampaign}
          onClose={() => setCampaignToDelete(null)}
        />
      )}
    </div>
  );
}
