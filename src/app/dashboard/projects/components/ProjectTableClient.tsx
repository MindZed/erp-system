"use client";

import React from "react";
import Link from "next/link";
import { ProjectStatus, Priority } from "@prisma/client";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface ProjectTableItem {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  priority: Priority;
  progress: number;
  budgetAmount: number | null;
  currency: string;
  startDate: Date | null;
  endDate: Date | null;
  client: { name: string };
  manager: { name: string | null };
  tasks: Array<{ price: number | null; invoiceId: string | null }>;
}

interface ProjectTableClientProps {
  projects: ProjectTableItem[];
  isManagerOrAdmin: boolean;
}

export default function ProjectTableClient({ projects, isManagerOrAdmin }: ProjectTableClientProps) {
  if (projects.length === 0) {
    return (
      <tbody>
        <tr>
          <td colSpan={8} className="px-6 py-20 text-center">
            <div className="flex flex-col items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[36px] text-text-muted">folder_open</span>
              <p className="text-sm font-medium text-text-primary">No projects found</p>
              <p className="text-xs text-text-muted">No projects match your active search filters.</p>
            </div>
          </td>
        </tr>
      </tbody>
    );
  }

  const getStatusBadge = (status: ProjectStatus) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-success/10 text-status-success border border-status-success/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            In Progress
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-success/15 text-status-success border border-status-success/30">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            Completed
          </span>
        );
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-info/10 text-status-info border border-status-info/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-info" />
            Planning
          </span>
        );
      case "ON_HOLD":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-warning/10 text-status-warning border border-status-warning/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-warning" />
            On Hold
          </span>
        );
      case "DELAYED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-danger/10 text-status-danger border border-status-danger/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-danger" />
            Delayed
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-muted border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-secondary">
            {status}
          </span>
        );
    }
  };

  const getPriorityBadge = (priority: Priority) => {
    switch (priority) {
      case "URGENT":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-status-danger/10 text-status-danger border border-status-danger/20">
            Urgent
          </span>
        );
      case "HIGH":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-status-warning/10 text-status-warning border border-status-warning/20">
            High
          </span>
        );
      case "MEDIUM":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-surface-elevated text-text-secondary border border-border-subtle">
            Normal
          </span>
        );
      case "LOW":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-surface-panel text-text-muted border border-border-subtle">
            Low
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-surface-elevated text-text-secondary">
            {priority}
          </span>
        );
    }
  };

  const getInitials = (name?: string | null) => {
    if (!name) return "MZ";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const formatDate = (date?: Date | null) => {
    if (!date) return "---";
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <tbody className="divide-y divide-white/[0.04] text-[13px] font-body-md text-text-secondary">
      {projects.map((project) => {
        const totalQuoted =
          project.budgetAmount ||
          (project.tasks || []).reduce((sum, t) => sum + (t.price || 0), 0);
        const totalBilled = (project.tasks || [])
          .filter((t) => t.invoiceId)
          .reduce((sum, t) => sum + (t.price || 0), 0);
        const billedPct =
          totalQuoted > 0 ? Math.round((totalBilled / totalQuoted) * 100) : 0;
        const projectCode = `PRJ-MZ-${project.id.slice(-6).toUpperCase()}`;

        return (
          <tr
            key={project.id}
            className="h-[56px] hover:bg-surface-card/60 transition-colors group"
          >
            {/* Project & Code */}
            <td className="px-4 py-2.5">
              <div className="flex flex-col">
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  className="font-medium text-text-primary hover:text-action-red transition-colors flex items-center gap-1.5 leading-snug"
                >
                  <span>{project.name}</span>
                </Link>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-data-mono text-[11px] text-text-muted">
                    {projectCode}
                  </span>
                  {project.description && (
                    <span className="px-1.5 py-0.5 rounded bg-surface-elevated text-[10px] text-text-secondary uppercase font-semibold max-w-[140px] truncate">
                      {project.description}
                    </span>
                  )}
                </div>
              </div>
            </td>

            {/* Client & Lead */}
            <td className="px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary-container text-on-primary-container text-[11px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(project.client.name)}
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-text-primary text-[12px] font-medium truncate max-w-[150px]">
                    {project.client.name}
                  </span>
                  <span className="text-text-muted text-[11px] truncate max-w-[150px]">
                    {project.manager?.name || "Unassigned"}
                  </span>
                </div>
              </div>
            </td>

            {/* Status */}
            <td className="px-4 py-2.5 whitespace-nowrap">
              {getStatusBadge(project.status)}
            </td>

            {/* Priority */}
            <td className="px-4 py-2.5 whitespace-nowrap">
              {getPriorityBadge(project.priority)}
            </td>

            {/* Progress */}
            <td className="px-4 py-2.5">
              <div className="flex flex-col gap-1 w-full max-w-[130px]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-data-mono text-text-primary font-medium">
                    {project.progress}%
                  </span>
                  <span className="text-text-muted text-[10px]">
                    {project.tasks.length} Deliverables
                  </span>
                </div>
                <div className="w-full h-1 bg-surface-elevated rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      project.progress >= 100
                        ? "bg-status-success"
                        : project.progress > 50
                        ? "bg-action-red"
                        : "bg-primary"
                    }`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
            </td>

            {/* Quoted vs Billed */}
            <td className="px-4 py-2.5 text-right font-data-mono whitespace-nowrap">
              <div className="flex flex-col items-end leading-tight">
                <div className="text-text-primary font-medium text-[12px]">
                  <CurrencyValue value={totalBilled} currency={project.currency} />
                  <span className="text-text-muted font-normal ml-1">
                    / <CurrencyValue value={totalQuoted} currency={project.currency} />
                  </span>
                </div>
                <span
                  className={`text-[10px] mt-0.5 ${
                    billedPct >= 100
                      ? "text-status-success font-semibold"
                      : "text-text-muted"
                  }`}
                >
                  {billedPct}% Billed
                </span>
              </div>
            </td>

            {/* Target Date */}
            <td className="px-4 py-2.5 whitespace-nowrap">
              <div className="flex items-center gap-1.5 font-data-mono text-[12px] text-text-primary">
                <span className="material-symbols-outlined text-[14px] text-text-muted">
                  calendar_today
                </span>
                <span>{formatDate(project.endDate)}</span>
              </div>
            </td>

            {/* Actions */}
            <td className="px-4 py-2.5 text-right whitespace-nowrap">
              <div className="inline-flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  title="Open Project Workspace"
                  className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">launch</span>
                </Link>

                {isManagerOrAdmin && (
                  <>
                    <Link
                      href={`/dashboard/projects/${project.id}/edit`}
                      title="Edit Project"
                      className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </Link>

                    <DeleteTargetButton
                      targetId={project.id}
                      target="project"
                      targetName={project.name}
                      className="p-1 rounded text-text-muted hover:text-status-danger hover:bg-surface-elevated transition-colors"
                    />
                  </>
                )}
              </div>
            </td>
          </tr>
        );
      })}
    </tbody>
  );
}
