// src/app/dashboard/projects/[projectId]/[taskId]/components/SubtaskForm.tsx

"use client";

import { UserRole } from "@prisma/client";
import { useActionState, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { createSubtask, updateSubtask } from "@/actions/project/project.actions";
import { TaskStatus } from "@prisma/client";

interface SubtaskFormProps {
  taskId: string;
  projectId: string;
  taskName: string;
  assignees: { id: string; name: string | null; role: UserRole }[];
  currentUserId: string;
  currentUserRole: UserRole;
  taskStartDate?: Date | null;
  taskEndDate?: Date | null;
  startCollapsed?: boolean; // ✅ NEW PROP TO CONTROL INITIAL STATE
  initialSubtask?: {
    id: string;
    name: string;
    description: string | null;
    assignedToId: string;
    endDate: string | null;
    status: TaskStatus;
    statusReason: string | null;
    createdById: string;
    assignedById?: string | null;
  };
}

const initialState = { message: "" };

export default function SubtaskForm({
  taskId,
  projectId,
  taskName,
  assignees = [],
  currentUserId,
  currentUserRole,
  taskStartDate,
  taskEndDate,
  startCollapsed = false,
  initialSubtask,
}: SubtaskFormProps) {
  const isEdit = !!initialSubtask;

  // ✅ STATE FOR TOGGLING THE FORM
  const [isOpen, setIsOpen] = useState(!startCollapsed);

  const actionHandler = isEdit ? updateSubtask : createSubtask;
  const [state, dispatch] = useActionState(actionHandler, initialState);

  useEffect(() => {
    if (!state.message) return; // Guard clause to do nothing if empty

    if (state.message.startsWith("Error")) {
      toast.error(state.message);
    } else {
      toast.success(state.message);

      // Auto-collapse on success, deferred to prevent cascading renders
      if (startCollapsed) {
        const timer = setTimeout(() => {
          setIsOpen(false);
        }, 400); // 400ms delay gives the user time to see the success state

        return () => clearTimeout(timer); // Cleanup the timer
      }
    }
  }, [state.message, startCollapsed]);

  const defaultAssignedToId = isEdit ? initialSubtask!.assignedToId : "";

  const formatDate = (date: string | null | undefined): string => {
    if (!date) return "";
    const d = new Date(date);
    return isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
  };

  const filteredAssignees =
    currentUserRole === UserRole.EMPLOYEE
      ? assignees.filter((u) => u.id === currentUserId)
      : assignees;

  const minTaskDate = taskStartDate ? new Date(taskStartDate).toISOString().split('T')[0] : undefined;
  const maxTaskDate = taskEndDate ? new Date(taskEndDate).toISOString().split('T')[0] : undefined;

  // ✅ RENDER TOGGLE BUTTON IF COLLAPSED
  if (startCollapsed && !isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full bg-zGrey-1 border border-zGrey-2 p-6 rounded-3xl shadow-xl flex items-center justify-center gap-3 hover:border-primaryRed hover:text-primaryRed transition-all text-white font-black uppercase tracking-widest text-sm group"
      >
        <span className="text-primaryRed text-xl group-hover:scale-125 transition-transform">➕</span>
        Initialize Subtask
      </button>
    );
  }

  // ✅ THE CORE FORM CONTENT
  const formContent = (
    <form action={dispatch} className="space-y-6 w-full">
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="projectId" value={projectId} />

      {isEdit && (
        <>
          <input type="hidden" name="id" value={initialSubtask!.id} />
          <input type="hidden" name="assignedById" value={initialSubtask!.assignedById ?? ""} />
        </>
      )}

      <div className="flex flex-col items-center justify-center mb-10 text-center relative">
        {/* CLOSE BUTTON IF IT WAS OPENED FROM COLLAPSED STATE */}
        {startCollapsed && (
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="absolute right-0 top-0 text-zGrey-3 hover:text-primaryRed transition-colors p-2 text-lg"
          >
            ✖
          </button>
        )}

        <h2 className="text-2xl font-black uppercase tracking-widest text-white mt-2">
          {isEdit ? "Reconfigure Subtask" : "Subtask Initialization"}
        </h2>
        <div className="flex items-center gap-3 mt-3">
          <span className="h-[2px] w-6 bg-primaryRed rounded-full"></span>
          <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest">
            Parent Node: <span className="text-white italic">{taskName}</span>
          </p>
          <span className="h-[2px] w-6 bg-primaryRed rounded-full"></span>
        </div>
      </div>

      {state.message && (
        <div className={`p-4 mb-8 text-center rounded-xl border text-[10px] font-black uppercase tracking-widest ${state.message.startsWith("Error") ? "bg-red-900/10 border-red-500/50 text-red-500" : "bg-green-900/10 border-green-500/50 text-green-500"}`}>
          {state.message}
        </div>
      )}

      <div>
        <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">Subtask Designation <span className="text-primaryRed">*</span></label>
        <input type="text" name="name" required defaultValue={initialSubtask?.name || ""} className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm" placeholder="ENTER SUBTASK TITLE" />
      </div>

      <div>
        <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">Objective Brief</label>
        <textarea name="description" rows={3} defaultValue={initialSubtask?.description || ""} className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm min-h-[100px]" placeholder="BRIEF SUBTASK DETAILS..." />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">Assign Operator <span className="text-primaryRed">*</span></label>
          <select name="assignedToId" required defaultValue={defaultAssignedToId} className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-xs font-black uppercase tracking-widest" style={{ colorScheme: "dark" }}>
            <option value="" disabled className="text-zGrey-3">SELECT ASSIGNEE</option>
            {filteredAssignees.map((user) => (
              <option key={user.id} value={user.id} className="p-2 mb-1">{user.name} ({user.role})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">Deadline</label>
          <input type="date" name="endDate" min={minTaskDate} max={maxTaskDate} defaultValue={formatDate(initialSubtask?.endDate)} className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm" style={{ colorScheme: "dark" }} />
          {(minTaskDate || maxTaskDate) && (
            <p className="text-[9px] text-primaryRed font-bold uppercase tracking-widest mt-2">
              Valid Window: {minTaskDate ? new Date(minTaskDate).toLocaleDateString("en-GB") : "Any"} TO {maxTaskDate ? new Date(maxTaskDate).toLocaleDateString("en-GB") : "Any"}
            </p>
          )}
        </div>
      </div>

      {isEdit && (
        <div className="border-t border-zGrey-2 pt-6 mt-6 space-y-6">
          <div>
            <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">Op Status <span className="text-primaryRed">*</span></label>
            <select name="status" required defaultValue={initialSubtask?.status} className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-xs font-black uppercase tracking-widest" style={{ colorScheme: "dark" }}>
              {Object.values(TaskStatus).map((status) => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">Status Remarks</label>
            <textarea name="statusReason" rows={2} defaultValue={initialSubtask?.statusReason || ""} placeholder="REASON FOR CURRENT STATUS..." className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm" />
          </div>
        </div>
      )}

      <div className="pt-6 mt-4 border-t border-zGrey-2">
        <button type="submit" className="w-full py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all duration-300 text-white bg-primaryRed hover:bg-red-700 shadow-lg shadow-primaryRed/20">
          {isEdit ? "Update Parameters" : "Initialize Subtask"}
        </button>
      </div>
    </form>
  );

  // If inline, wrap it in the nice card styling
  if (startCollapsed && isOpen) {
    return (
      <div className="bg-zGrey-1 border border-zGrey-2 p-6 md:p-8 rounded-3xl shadow-2xl relative">
        {formContent}
      </div>
    );
  }

  // Standalone mode (/new and /edit pages)
  return formContent;
}