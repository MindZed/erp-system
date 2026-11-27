"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CategoryIcon } from "./CategoryIcon";
import CategoryModal from "./CategoryModal";
import CsvImportModal from "./CsvImportModal";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  _count?: { leads: number };
}

interface LeadDashboardClientProps {
  categories: Category[];
}

export default function LeadDashboardClient({ categories }: LeadDashboardClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);

  const totalLeads = categories.reduce((sum, c) => sum + (c._count?.leads || 0), 0);

  const handleOpenCreate = () => {
    setCategoryToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: React.MouseEvent, category: Category) => {
    e.preventDefault();
    e.stopPropagation();
    setCategoryToEdit(category);
    setIsModalOpen(true);
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16">
      {/* Top Header Section with Breadcrumb, Title and Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 font-body-sm text-[11px] text-text-muted mb-1">
            <span>Operations &amp; CRM</span>
            <span>/</span>
            <span className="text-text-primary font-medium">Leads &amp; Pipeline</span>
          </div>
          <div className="relative inline-block">
            <h1 className="font-display text-[28px] leading-[34px] font-semibold text-text-primary tracking-tight">
              Lead Verticals
            </h1>
            <div className="w-10 h-[3px] bg-primary-container mt-1.5 rounded-full" />
          </div>
          <p className="font-body-md text-xs text-text-secondary mt-1 max-w-2xl">
            Segment and manage target industry verticals, lead quotas, and qualification velocity.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto shrink-0">
          <Link
            href="/dashboard/leads/campaigns"
            className="h-9 px-3.5 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
          >
            <span className="material-symbols-outlined text-[16px] text-text-muted">campaign</span>
            <span>Open Campaigns</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsCsvImportOpen(true)}
            className="h-9 px-3.5 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
          >
            <span className="material-symbols-outlined text-[16px] text-text-muted">file_upload</span>
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="h-9 px-3.5 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">add_circle</span>
            <span>New Category</span>
          </button>

          <Link
            href="/dashboard/leads/new"
            className="h-9 px-4 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm shadow-action-red/20"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>New Lead</span>
          </Link>
        </div>
      </div>

      {/* Daily Safety Quota Bar (Unified 4-section strip) */}
      <div className="w-full bg-surface-card rounded-xl border border-border-subtle shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-border-subtle overflow-hidden">
        {/* Section 1: WhatsApp Gateway */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-status-success text-[18px]">chat</span>
              <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
                WhatsApp Meta API
              </span>
            </div>
            <span className="font-data-mono text-xs font-semibold text-text-primary">18 / 20</span>
          </div>
          <div className="w-full bg-surface-panel rounded-full h-1.5 overflow-hidden my-1 border border-border-subtle">
            <div className="bg-status-success h-full rounded-full" style={{ width: "90%" }} />
          </div>
          <div className="flex items-center justify-between text-text-muted font-body-sm text-[11px] mt-1.5">
            <span>Daily Safe Dispatch Cap</span>
            <span className="font-data-mono text-status-warning font-medium">90%</span>
          </div>
        </div>

        {/* Section 2: Resend Email Gateway */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-status-info text-[18px]">mail</span>
              <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
                Resend Cold Email
              </span>
            </div>
            <span className="font-data-mono text-xs font-semibold text-text-primary">14 / 20</span>
          </div>
          <div className="w-full bg-surface-panel rounded-full h-1.5 overflow-hidden my-1 border border-border-subtle">
            <div className="bg-status-info h-full rounded-full" style={{ width: "70%" }} />
          </div>
          <div className="flex items-center justify-between text-text-muted font-body-sm text-[11px] mt-1.5">
            <span>SPF / DKIM Bound Limit</span>
            <span className="font-data-mono text-text-secondary font-medium">70%</span>
          </div>
        </div>

        {/* Section 3: Total Pipeline Leads */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Total Active Pipeline
            </span>
            <span className="material-symbols-outlined text-primary text-[18px]">hub</span>
          </div>
          <div className="flex items-baseline gap-2 my-0.5">
            <span className="font-display text-[26px] leading-tight font-semibold text-text-primary">
              {totalLeads}
            </span>
            <span className="font-body-sm text-xs text-text-secondary">Leads In Flight</span>
          </div>
          <p className="font-body-sm text-[11px] text-text-muted">
            Across {categories.length} industry verticals
          </p>
        </div>

        {/* Section 4: Conversion Velocity */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Qualification Velocity
            </span>
            <span className="material-symbols-outlined text-status-success text-[18px]">trending_up</span>
          </div>
          <div className="flex items-baseline gap-2 my-0.5">
            <span className="font-display text-[26px] leading-tight font-semibold text-text-primary">
              18.4%
            </span>
            <span className="font-body-sm text-[11px] text-status-success font-medium">+2.1% MoM</span>
          </div>
          <p className="font-body-sm text-[11px] text-text-muted">Lead-to-Client conversion rate</p>
        </div>
      </div>

      {/* Main Grid of Lead Vertical Cards */}
      {categories.length === 0 ? (
        <div className="w-full bg-surface-panel rounded-xl p-16 border border-border-subtle text-center text-text-muted">
          <span className="material-symbols-outlined text-[36px] text-text-muted mb-2">category</span>
          <p className="text-sm font-medium text-text-primary">No lead verticals established yet.</p>
          <p className="text-xs text-text-muted mt-1">
            Click &quot;New Category&quot; to define your first industry vertical.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {categories.map((category) => {
            const cardColor = category.color || "#B33030";
            const leadCount = category._count?.leads || 0;

            return (
              <div
                key={category.id}
                className="bg-surface-card rounded-xl p-5 border border-border-subtle hover:border-border-accent flex flex-col justify-between transition-all duration-200 group shadow-sm relative overflow-hidden"
              >
                {/* Top Subtle Color Accent */}
                <div
                  className="absolute top-0 left-0 right-0 h-1 transition-all group-hover:h-1.5"
                  style={{ backgroundColor: cardColor }}
                />

                <div>
                  {/* Top Row Header */}
                  <div className="flex items-start justify-between gap-3 mb-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border border-border-subtle"
                        style={{ backgroundColor: `${cardColor}20`, color: cardColor }}
                      >
                        <CategoryIcon
                          iconName={category.icon || category.slug}
                          className="h-5 w-5"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-headline-sm text-sm font-semibold text-text-primary group-hover:text-action-red transition-colors truncate">
                          {category.name}
                        </h3>
                        <span className="font-data-mono text-[10px] text-text-muted uppercase tracking-wider">
                          Vertical #{category.slug.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleOpenEdit(e, category)}
                        title="Edit Vertical"
                        className="p-1 text-text-muted hover:text-text-primary hover:bg-surface-elevated rounded transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="font-body-sm text-xs text-text-secondary line-clamp-2 mb-3">
                    {category.description || "Segmented enterprise leads and campaign targeting."}
                  </p>

                  {/* Embedded Metric Row */}
                  <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-lg bg-surface-panel border border-border-subtle mb-3">
                    <div className="flex flex-col">
                      <span className="font-body-sm text-[10px] uppercase text-text-muted tracking-wider">
                        Total Leads
                      </span>
                      <span className="font-data-mono text-sm font-semibold text-text-primary mt-0.5">
                        {leadCount}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-body-sm text-[10px] uppercase text-text-muted tracking-wider">
                        Status
                      </span>
                      <span className="font-data-mono text-sm font-semibold text-status-success mt-0.5 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                        Active
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="font-body-sm text-[10px] uppercase text-text-muted tracking-wider">
                        Pipeline
                      </span>
                      <span className="font-data-mono text-sm font-semibold text-text-secondary mt-0.5">
                        {leadCount > 0 ? "In Flight" : "Idle"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer / View Pipeline CTA */}
                <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-[11px] text-text-muted font-body-sm">
                    {leadCount} leads in pipeline
                  </span>
                  <Link
                    href={`/dashboard/leads/categories/${category.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-text-primary hover:text-action-red transition-colors group-hover:translate-x-0.5"
                  >
                    <span>View Workspace</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Category Modal (Create / Edit) */}
      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categoryToEdit={categoryToEdit}
        onSuccess={() => {
          setIsModalOpen(false);
          router.refresh();
        }}
      />

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={isCsvImportOpen}
        onClose={() => setIsCsvImportOpen(false)}
        categories={categories}
        onSuccess={() => {
          setIsCsvImportOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
