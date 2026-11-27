"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import TaskForm from "./TaskForm";
import BulkTaskCreatePanel from "./BulkTaskCreatePanel";

type Mode = "single" | "bulk";

type Assignee = { id: string; name: string; role: string };

interface TaskCreateModeSwitcherProps {
  projectId: string;
  projectName: string;
  assignees: Assignee[];
  currentUserId: string;
  projectStartDate?: Date | null;
  projectEndDate?: Date | null;
  initialMode?: Mode;
}

export default function TaskCreateModeSwitcher({
  projectId,
  projectName,
  assignees,
  currentUserId,
  projectStartDate,
  projectEndDate,
  initialMode = "single",
}: TaskCreateModeSwitcherProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initial: Mode = useMemo(() => {
    const urlMode = searchParams.get("mode");
    if (urlMode === "bulk") return "bulk";
    if (urlMode === "single") return "single";
    return initialMode;
  }, [initialMode, searchParams]);

  const [mode, setMode] = useState<Mode>(initial);

  const updateMode = (next: Mode) => {
    setMode(next);

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("mode", next);

    const qs = nextParams.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  };

  return (
    <div className="space-y-6">
      {/* Segmented Mode Switcher */}
      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-surface-card border border-border-subtle rounded-lg shadow-sm">
          <button
            type="button"
            onClick={() => updateMode("single")}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-all flex items-center gap-1.5 ${
              mode === "single"
                ? "bg-surface-elevated text-text-primary shadow-sm"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                mode === "single" ? "bg-action-red" : "bg-text-muted"
              }`}
            />
            Single Task
          </button>
          <button
            type="button"
            onClick={() => updateMode("bulk")}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-all flex items-center gap-1.5 ${
              mode === "bulk"
                ? "bg-surface-elevated text-text-primary shadow-sm"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">table_rows</span>
            Bulk Entry
          </button>
        </div>

        <div className="font-data-mono text-xs text-text-muted">
          Project: <span className="text-text-primary font-medium">{projectName}</span>
        </div>
      </div>

      {mode === "single" ? (
        <div className="w-full bg-surface-card border border-border-subtle rounded-xl p-6 sm:p-8 relative shadow-sm overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-primary-container" />
          <TaskForm
            projectId={projectId}
            projectName={projectName}
            assignees={assignees}
            currentUserId={currentUserId}
            projectStartDate={projectStartDate}
            projectEndDate={projectEndDate}
          />
        </div>
      ) : (
        <BulkTaskCreatePanel projectId={projectId} assignees={assignees} />
      )}
    </div>
  );
}
