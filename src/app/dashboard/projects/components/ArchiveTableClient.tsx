"use client";

import React from "react";
import Link from "next/link";
import RestoreProjectButton from "@/app/components/crud/RestoreProjectButton";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface ArchiveTableClientProps {
  projects: any[];
  isAdmin: boolean;
  currentUserId?: string;
}

export default function ArchiveTableClient({
  projects,
  isAdmin,
  currentUserId,
}: ArchiveTableClientProps) {
  if (projects.length === 0) {
    return (
      <tbody>
        <tr>
          <td colSpan={7} className="px-6 py-20 text-center">
            <div className="flex flex-col items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[36px] text-text-muted">archive</span>
              <p className="text-sm font-medium text-text-primary">Archive Vault is empty</p>
              <p className="text-xs text-text-muted">
                No archived records found matching your active filter criteria.
              </p>
            </div>
          </td>
        </tr>
      </tbody>
    );
  }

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
        const canRestore = isAdmin || project.managerId === currentUserId;
        const projectCode = `PRJ-MZ-${project.id.slice(-6).toUpperCase()}`;

        return (
          <tr
            key={project.id}
            className="h-16 hover:bg-surface-card/60 transition-colors group"
          >
            {/* Project Identity & Code */}
            <td className="px-5 py-3">
              <div className="flex flex-col gap-1">
                {isAdmin ? (
                  <Link
                    href={`/dashboard/projects/${project.id}`}
                    className="font-headline-sm text-headline-sm text-text-primary group-hover:text-action-red transition-colors"
                  >
                    {project.name}
                  </Link>
                ) : (
                  <span className="font-headline-sm text-headline-sm text-text-primary">
                    {project.name}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <span className="font-data-mono text-data-mono text-text-muted font-semibold tracking-wider">
                    {projectCode}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-surface-card border border-border-subtle text-text-secondary font-data-mono text-[10px]">
                    Archived Ledger
                  </span>
                </div>
              </div>
            </td>

            {/* Client & Lead */}
            <td className="px-4 py-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-text-primary font-medium">{project.client.name}</span>
                <span className="font-body-sm text-body-sm text-text-muted flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">person</span>
                  {project.manager?.name || "Unassigned"}
                </span>
              </div>
            </td>

            {/* Archived Date */}
            <td className="px-4 py-3 whitespace-nowrap">
              <span className="font-data-mono text-data-mono text-text-primary">
                {formatDate(project.deletedAt)}
              </span>
            </td>

            {/* Archived By */}
            <td className="px-4 py-3">
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center font-data-mono text-[10px] font-bold">
                  {(project.manager?.name || "A")[0]}
                </div>
                <div className="flex flex-col">
                  <span className="text-text-primary font-medium leading-none text-xs">
                    {project.manager?.name || "System"}
                  </span>
                  <span className="font-data-mono text-[10px] text-text-muted leading-tight mt-0.5">
                    Lead
                  </span>
                </div>
              </div>
            </td>

            {/* Reason & Retention Notes */}
            <td className="px-4 py-3">
              <p
                className="font-body-sm text-body-sm text-text-secondary line-clamp-2 max-w-sm"
                title={project.deleteReason || "Standard non-destructive cold storage."}
              >
                {project.deleteReason || "Standard non-destructive cold storage."}
              </p>
            </td>

            {/* Lifetime Billed */}
            <td className="px-4 py-3 text-right font-data-mono text-data-mono text-text-primary whitespace-nowrap">
              <CurrencyValue
                value={project.budgetAmount || 0}
                currency={project.currency || "INR"}
              />
            </td>

            {/* Operations */}
            <td className="px-5 py-3 text-right whitespace-nowrap">
              {canRestore ? (
                <RestoreProjectButton
                  projectId={project.id}
                  projectName={project.name}
                />
              ) : (
                <span className="px-2 py-1 rounded bg-surface-card border border-border-subtle text-[11px] font-data-mono text-text-muted">
                  Protected Record
                </span>
              )}
            </td>
          </tr>
        );
      })}
    </tbody>
  );
}
