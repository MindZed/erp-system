"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

const taskStatusColorMap: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  PENDING: { bg: "bg-surface-panel", text: "text-text-muted", dot: "bg-text-muted", label: "Pending" },
  ACTIVE: { bg: "bg-status-success/10", text: "text-status-success", dot: "bg-status-success", label: "In Progress" },
  IN_PROGRESS: { bg: "bg-status-success/10", text: "text-status-success", dot: "bg-status-success", label: "In Progress" },
  WAITING_FOR_CLIENT: { bg: "bg-status-warning/10", text: "text-status-warning", dot: "bg-status-warning", label: "Waiting on Client" },
  BLOCKED: { bg: "bg-status-danger/10", text: "text-status-danger", dot: "bg-status-danger", label: "Blocked" },
  NEEDS_REVISION: { bg: "bg-status-warning/10", text: "text-status-warning", dot: "bg-status-warning", label: "Needs Revision" },
  COMPLETED: { bg: "bg-status-success/15", text: "text-status-success", dot: "bg-status-success", label: "Completed" },
  APPROVED: { bg: "bg-status-success/20", text: "text-status-success", dot: "bg-status-success", label: "Approved" },
  CANCELLED: { bg: "bg-surface-card", text: "text-text-muted", dot: "bg-text-muted", label: "Cancelled" },
};

const formatDate = (date?: Date | string | null) => {
  if (!date) return "---";
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

export default function TaskRowClient({
  task,
  projectId,
  userId,
  userRole,
  isManagerOrAdmin,
  currency = "INR",
}: {
  task: any;
  projectId: string;
  userId: string;
  userRole: string;
  isManagerOrAdmin: boolean;
  taskStatusStyles?: Record<string, string>;
  currency?: string;
}) {
  const [open, setOpen] = useState(false);
  const assignedUsers = task.assignedUsers || [];
  const statusMeta = taskStatusColorMap[task.status] || {
    bg: "bg-surface-panel",
    text: "text-text-secondary",
    dot: "bg-text-secondary",
    label: task.status,
  };

  const hasSubtasks = (task.subtasks || []).length > 0;

  return (
    <>
      <tr className="hover:bg-surface-card/60 transition-colors group border-b border-border-subtle last:border-0 h-[56px]">
        {/* Task & Deliverable */}
        <td className="px-5 py-3">
          <div className="flex items-start gap-2.5">
            {hasSubtasks ? (
              <button
                type="button"
                onClick={() => setOpen(!open)}
                className="text-text-muted hover:text-text-primary mt-0.5 transition-transform w-5 h-5 flex items-center justify-center rounded hover:bg-surface-elevated"
                title="Toggle Subtasks"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {open ? "expand_more" : "chevron_right"}
                </span>
              </button>
            ) : (
              <span className="w-5 h-5 flex items-center justify-center text-text-muted/30">
                •
              </span>
            )}

            <div className="flex flex-col items-start leading-snug">
              <Link
                href={`/dashboard/projects/${projectId}/${task.id}`}
                className="font-medium text-text-primary text-[13px] hover:text-action-red transition-colors cursor-pointer"
              >
                {task.name}
              </Link>
              <div className="flex items-center gap-2 mt-0.5">
                {task.description && (
                  <span className="text-[11px] text-text-muted max-w-sm truncate">
                    {task.description}
                  </span>
                )}
                {hasSubtasks && (
                  <span className="font-data-mono text-[10px] text-text-muted px-1.5 py-0.2 rounded bg-surface-panel border border-border-subtle">
                    {task.subtasks.length} subtasks
                  </span>
                )}
              </div>
            </div>
          </div>
        </td>

        {/* Assigned Team Members (Oval Bubbles) */}
        <td className="px-4 py-3">
          {assignedUsers.length === 0 ? (
            <span className="text-[11px] text-text-muted italic">Unassigned</span>
          ) : (
            <div className="flex gap-1.5 flex-wrap">
              {assignedUsers.map((u: any) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-card border border-border-subtle text-text-secondary text-[11px] font-medium"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-action-red" />
                  <span>{u.name}</span>
                </span>
              ))}
            </div>
          )}
        </td>

        {/* Status */}
        <td className="px-4 py-3 whitespace-nowrap">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase border border-border-subtle ${statusMeta.bg} ${statusMeta.text}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
            {statusMeta.label}
          </span>
        </td>

        {/* Billing */}
        {isManagerOrAdmin && (
          <td className="px-4 py-3 whitespace-nowrap font-data-mono text-[12px]">
            {task.price ? (
              <div className="flex flex-col gap-0.5">
                <span className="text-text-primary font-medium">
                  <CurrencyValue value={task.price} currency={currency} />
                </span>
                {task.invoiceId ? (
                  <span className="text-[10px] text-status-success font-semibold">Billed</span>
                ) : (
                  <span className="text-[10px] text-status-warning">Unbilled</span>
                )}
              </div>
            ) : (
              <span className="text-text-muted text-[11px]">Non-billable</span>
            )}
          </td>
        )}

        {/* Created By */}
        <td className="px-4 py-3 text-text-muted text-xs whitespace-nowrap">
          {task.createdBy?.name || "System"}
        </td>

        {/* Target / Updated Date */}
        <td className="px-4 py-3 font-data-mono text-xs text-text-muted whitespace-nowrap">
          {formatDate(task.endDate || task.updatedAt)}
        </td>

        {/* Actions */}
        <td className="px-4 py-3 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
            <Link
              href={`/dashboard/projects/${projectId}/${task.id}`}
              className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
              title="Open Task Workspace"
            >
              <span className="material-symbols-outlined text-[17px]">launch</span>
            </Link>

            {isManagerOrAdmin && (
              <>
                <Link
                  href={`/dashboard/projects/${projectId}/${task.id}/edit`}
                  className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                  title="Edit Task"
                >
                  <span className="material-symbols-outlined text-[17px]">edit</span>
                </Link>

                <DeleteTargetButton
                  targetId={task.id}
                  parentId={projectId}
                  target="task"
                  targetName={task.name}
                  className="p-1 rounded text-text-muted hover:text-status-danger hover:bg-surface-elevated transition-colors"
                />
              </>
            )}
          </div>
        </td>
      </tr>

      {/* Subtasks Accordion */}
      <AnimatePresence>
        {open &&
          task.subtasks?.map((sub: any) => (
            <tr
              key={sub.id}
              className="bg-surface-panel/40 border-b border-border-subtle/50 text-xs text-text-secondary"
            >
              <td className="px-5 py-2.5 pl-12" colSpan={2}>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[14px] text-text-muted">
                    subdirectory_arrow_right
                  </span>
                  <span className="font-medium text-text-primary">{sub.name}</span>
                  {sub.assignedTo && (
                    <span className="text-[11px] text-text-muted">
                      • Assigned: {sub.assignedTo.name}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-2.5">
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-surface-card border border-border-subtle text-text-secondary">
                  {sub.status}
                </span>
              </td>
              <td className="px-4 py-2.5 font-data-mono text-[11px] text-text-muted" colSpan={4}>
                Due: {formatDate(sub.endDate)}
              </td>
            </tr>
          ))}
      </AnimatePresence>
    </>
  );
}
