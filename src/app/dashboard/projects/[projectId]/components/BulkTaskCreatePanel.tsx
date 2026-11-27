"use client";

import { useActionState, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { bulkCreateTasks } from "@/actions/project/project.actions";

type Assignee = { id: string; name: string; role: string };

interface BulkTaskCreatePanelProps {
  projectId: string;
  assignees: Assignee[];
}

const initialState = { message: "" };

export default function BulkTaskCreatePanel({ projectId, assignees }: BulkTaskCreatePanelProps) {
  const [state, dispatch, isPending] = useActionState(bulkCreateTasks.bind(null, projectId), initialState);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);

  useEffect(() => {
    if (!state.message) return;
    if (state.message.startsWith("Error")) toast.error(state.message);
    else toast.success(state.message);
  }, [state.message]);

  return (
    <div id="bulk-init" className="bg-surface-card border border-border-subtle rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-border-subtle bg-surface-panel/40">
        <h3 className="text-sm font-semibold text-text-primary">Bulk Task Entry</h3>
        <p className="text-[11px] text-text-muted mt-0.5">
          One task per line. Optional format: <span className="text-text-primary font-mono">Task Name | YYYY-MM-DD | YYYY-MM-DD</span>
        </p>
      </div>

      <form action={dispatch} className="p-6 space-y-5">
        {state.message && (
          <div
            className={`p-3 rounded-lg border text-xs font-medium text-center ${
              state.message.startsWith("Error")
                ? "bg-status-danger/10 border-status-danger/30 text-status-danger"
                : "bg-status-success/10 border-status-success/30 text-status-success"
            }`}
          >
            {state.message}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-label-sm uppercase tracking-wider text-text-muted font-semibold mb-2">
            Assign Team Members <span className="text-action-red">*</span>
          </label>
          <div className="flex flex-wrap gap-2 mb-2 p-3 min-h-[46px] bg-surface-panel border border-border-subtle rounded-lg">
            {selectedAssignees.length === 0 && (
              <span className="text-xs text-text-muted italic my-auto">Select team members below...</span>
            )}
            {selectedAssignees.map((id) => {
              const user = assignees.find((a) => a.id === id);
              if (!user) return null;
              return (
                <div
                  key={id}
                  className="flex items-center gap-1.5 bg-primary-container/20 border border-action-red text-text-primary px-3 py-1 rounded-full text-xs font-medium"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-action-red" />
                  <span>{user.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedAssignees((prev) => prev.filter((x) => x !== id))}
                    className="text-text-muted hover:text-text-primary ml-1"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            {assignees.map((user) => {
              const isSelected = selectedAssignees.includes(user.id);
              if (isSelected) return null;
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => setSelectedAssignees((prev) => [...prev, user.id])}
                  className="px-3 py-1 rounded-full text-xs font-medium transition-all border bg-surface-panel text-text-secondary border-border-subtle hover:text-text-primary hover:bg-surface-elevated"
                >
                  + {user.name}
                </button>
              );
            })}
          </div>
        </div>

        {selectedAssignees.map((id) => (
          <input key={id} type="hidden" name="assignedUserIds" value={id} />
        ))}

        <div>
          <label htmlFor="tasksText" className="block text-[11px] font-label-sm uppercase tracking-wider text-text-muted font-semibold mb-2">
            Task List Lines
          </label>
          <textarea
            id="tasksText"
            name="tasksText"
            rows={6}
            placeholder={`Stripe Webhook Handler | 2026-12-01 | 2026-12-05\nRazorpay Settlement Sync | 2026-12-05 | 2026-12-10`}
            className="w-full p-3 bg-surface-panel text-text-primary placeholder:text-text-muted font-mono text-xs rounded-lg border border-border-subtle focus:border-border-accent focus:outline-none transition-all resize-y"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="h-9 px-5 rounded-lg bg-action-red hover:bg-action-red-hover text-text-primary text-xs font-semibold shadow-[0_2px_8px_rgba(228,0,20,0.35)] transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[17px]">playlist_add</span>
            <span>{isPending ? "Importing..." : "Import Bulk Deliverables"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
