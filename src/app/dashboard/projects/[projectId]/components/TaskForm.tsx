"use client";

import { useActionState, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { createTask, updateTask } from "@/actions/project/project.actions";
import { TaskStatus } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface TaskFormProps {
  projectId: string;
  projectName: string;
  assignees: { id: string; name: string; role: string }[];
  currentUserId: string;
  projectStartDate?: Date | null;
  projectEndDate?: Date | null;
  initialTask?: {
    id: string;
    name: string;
    description: string | null;
    startDate: string | null;
    endDate: string | null;
    status: TaskStatus;
    statusReason: string | null;
    assignedUserIds: string[];
    price?: number | null;
  };
}

const initialState = { message: "" };

export default function TaskForm({
  projectId,
  projectName,
  assignees = [],
  projectStartDate,
  projectEndDate,
  initialTask,
}: TaskFormProps) {
  const isEdit = !!initialTask;
  const router = useRouter();

  const actionHandler = isEdit
    ? updateTask.bind(null, initialTask!.id, projectId)
    : createTask.bind(null, projectId);

  const [state, dispatch, isPending] = useActionState(actionHandler, initialState);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>(
    initialTask?.assignedUserIds || []
  );
  const [isBillable, setIsBillable] = useState<boolean>(
    initialTask?.price !== undefined && initialTask?.price !== null ? initialTask.price > 0 : true
  );

  useEffect(() => {
    if (state.message) {
      if (state.message.startsWith("Error")) {
        toast.error(state.message);
      } else {
        toast.success(state.message);
        router.push(`/dashboard/projects/${projectId}`);
      }
    }
  }, [state.message, projectId, router]);

  const toggleAssignee = (id: string) => {
    setSelectedAssignees((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const minDate = projectStartDate
    ? new Date(projectStartDate).toISOString().split("T")[0]
    : undefined;
  const maxDate = projectEndDate
    ? new Date(projectEndDate).toISOString().split("T")[0]
    : undefined;

  return (
    <form action={dispatch} className="space-y-8">
      {/* Hidden Assignee Inputs */}
      {selectedAssignees.map((uid) => (
        <input key={uid} type="hidden" name="assignedUserIds" value={uid} />
      ))}

      {state.message && state.message.startsWith("Error") && (
        <div className="p-3.5 rounded-lg bg-status-danger/10 border border-status-danger/30 text-status-danger text-xs font-medium">
          {state.message}
        </div>
      )}

      {/* Section 1: Identification & Scope */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
          <span className="font-label-sm text-[11px] text-text-muted uppercase tracking-wider font-semibold">
            01 / Identification &amp; Scope
          </span>
          <span className="font-data-mono text-[10px] text-text-muted bg-surface-panel px-2 py-0.5 rounded border border-border-subtle">
            {isEdit ? "TASK_REVISION" : "NEW_DELIVERABLE"}
          </span>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="name" className="block font-label-md text-xs text-text-secondary">
            Task Deliverable Name <span className="text-action-red">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={initialTask?.name || ""}
            placeholder="e.g., Stripe & Razorpay Billing Reconciliation Engine"
            className="w-full h-10 px-3.5 bg-surface-panel text-text-primary placeholder:text-text-muted font-body-md text-xs rounded-lg border border-border-subtle focus:border-border-accent focus:outline-none transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="description" className="block font-label-md text-xs text-text-secondary">
            Requirements &amp; Acceptance Criteria
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={initialTask?.description || ""}
            placeholder="Define milestone objectives, payload specifications, edge conditions, or testing requirements..."
            className="w-full p-3 bg-surface-panel text-text-primary placeholder:text-text-muted font-body-md text-xs rounded-lg border border-border-subtle focus:border-border-accent focus:outline-none transition-all resize-y"
          />
        </div>
      </div>

      {/* Section 2: Assigned Team Members (Oval Bubble Chips) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2 border-b border-border-subtle">
          <label className="block font-label-sm text-[11px] text-text-muted uppercase tracking-wider font-semibold">
            02 / Assigned Team Members
          </label>
          <span className="text-[11px] text-text-muted">
            Click team members to toggle allocation. Active state displays crimson indicator.
          </span>
        </div>

        <div className="p-3 bg-surface-panel rounded-lg border border-border-subtle flex flex-wrap items-center gap-2">
          {assignees.length === 0 ? (
            <p className="text-xs text-text-muted py-2">No team members available for allocation.</p>
          ) : (
            assignees.map((assignee) => {
              const isSelected = selectedAssignees.includes(assignee.id);
              return (
                <button
                  key={assignee.id}
                  type="button"
                  onClick={() => toggleAssignee(assignee.id)}
                  className={`group rounded-full px-3.5 py-1.5 text-xs font-medium flex items-center gap-2 transition-all border ${
                    isSelected
                      ? "bg-primary-container/20 text-text-primary border-action-red shadow-sm"
                      : "bg-surface-card text-text-secondary hover:text-text-primary hover:bg-surface-elevated border-border-subtle"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${
                      isSelected ? "bg-action-red" : "bg-text-muted"
                    }`}
                  />
                  <span>
                    {assignee.name}{" "}
                    <span className="text-text-muted font-normal text-[10px]">
                      | {assignee.role}
                    </span>
                  </span>
                  {isSelected && (
                    <span className="material-symbols-outlined text-[13px] text-text-muted group-hover:text-text-primary">
                      close
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Section 3: Execution Schedule */}
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
          <label className="block font-label-sm text-[11px] text-text-muted uppercase tracking-wider font-semibold">
            03 / Execution Schedule
          </label>
          <span className="font-data-mono text-[11px] text-action-red font-medium">
            Within project window
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="startDate" className="block font-label-md text-xs text-text-secondary">
              Start Date
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[16px] text-text-muted pointer-events-none">
                calendar_today
              </span>
              <input
                id="startDate"
                name="startDate"
                type="date"
                min={minDate}
                max={maxDate}
                defaultValue={initialTask?.startDate || ""}
                className="w-full h-10 pl-9 pr-3 bg-surface-panel text-text-primary font-mono text-xs rounded-lg border border-border-subtle focus:border-border-accent focus:outline-none transition-all [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="endDate" className="block font-label-md text-xs text-text-secondary">
              Due Date / Milestone Cutoff
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[16px] text-text-muted pointer-events-none">
                event_available
              </span>
              <input
                id="endDate"
                name="endDate"
                type="date"
                min={minDate}
                max={maxDate}
                defaultValue={initialTask?.endDate || ""}
                className="w-full h-10 pl-9 pr-3 bg-surface-panel text-text-primary font-mono text-xs rounded-lg border border-border-subtle focus:border-border-accent focus:outline-none transition-all [color-scheme:dark]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Billing & Financial Valuation */}
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
          <label className="block font-label-sm text-[11px] text-text-muted uppercase tracking-wider font-semibold">
            04 / Financial Valuation &amp; Ledger Allocation
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <span className="text-xs text-text-secondary">Billable Item:</span>
            <input
              type="checkbox"
              checked={isBillable}
              onChange={(e) => setIsBillable(e.target.checked)}
              className="accent-action-red rounded"
            />
          </label>
        </div>

        {isBillable && (
          <div className="space-y-1.5 max-w-sm">
            <label htmlFor="price" className="block font-label-md text-xs text-text-secondary">
              Billable Deliverable Price
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[16px] text-text-muted pointer-events-none">
                payments
              </span>
              <input
                id="price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                defaultValue={initialTask?.price ?? ""}
                placeholder="0.00"
                className="w-full h-10 pl-9 pr-3 bg-surface-panel text-text-primary font-mono text-xs rounded-lg border border-border-subtle focus:border-border-accent focus:outline-none transition-all"
              />
            </div>
          </div>
        )}
      </div>

      {/* Actions Footer */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border-subtle">
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="h-9 px-4 rounded-lg bg-surface-elevated hover:bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-medium transition-colors flex items-center justify-center"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="h-9 px-5 rounded-lg bg-action-red hover:bg-action-red-hover text-text-primary text-xs font-semibold shadow-[0_2px_8px_rgba(228,0,20,0.35)] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[17px]">
            {isEdit ? "check" : "add"}
          </span>
          <span>{isPending ? "Saving..." : isEdit ? "Update Deliverable" : "Create Task Deliverable"}</span>
        </button>
      </div>
    </form>
  );
}
