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
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-[0.2em]">Creation Mode</p>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => updateMode("single")}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                mode === "single"
                  ? "bg-primaryRed/15 border-primaryRed/50 text-primaryRed"
                  : "bg-zBlack border-zGrey-2 text-white hover:border-primaryRed hover:text-primaryRed"
              }`}
            >
              Single
            </button>
            <button
              type="button"
              onClick={() => updateMode("bulk")}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                mode === "bulk"
                  ? "bg-primaryRed/15 border-primaryRed/50 text-primaryRed"
                  : "bg-zBlack border-zGrey-2 text-white hover:border-primaryRed hover:text-primaryRed"
              }`}
            >
              Bulk
            </button>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest">Target</p>
          <p className="text-[11px] font-black uppercase tracking-widest text-white mt-1 truncate max-w-[380px]">
            {projectName}
          </p>
        </div>
      </div>

      {mode === "single" ? (
        <div className="bg-zGrey-1 w-full p-8 md:p-10 rounded-3xl border border-zGrey-2 shadow-2xl relative overflow-hidden">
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
