"use client";

import { UserRole } from "@prisma/client";
import { useActionState, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { createSubtask, updateSubtask } from "@/actions/project/project.actions";
import { TaskStatus } from "@prisma/client";
import { MindzedCalendarIcon } from "@/app/components/Svgs/svgs";

interface SubtaskFormProps {
  taskId: string;
  projectId: string;
  taskName: string;
  assignees: { id: string; name: string | null; role: UserRole }[];
  currentUserId: string;
  currentUserRole: UserRole;
  taskStartDate?: Date | null;
  taskEndDate?: Date | null;
  startCollapsed?: boolean; 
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
  const [isOpen, setIsOpen] = useState(!startCollapsed);

  const actionHandler = isEdit ? updateSubtask : createSubtask;
  const [state, dispatch] = useActionState(actionHandler, initialState);

  useEffect(() => {
    if (!state.message) return; 

    if (state.message.startsWith("Error")) {
      toast.error(state.message);
    } else {
      toast.success(state.message);
      if (startCollapsed) {
        const timer = setTimeout(() => {
          setIsOpen(false);
        }, 400); 
        return () => clearTimeout(timer); 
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

  const inputClasses = `
    mt-1 w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-4 pl-5 pr-5 text-sm text-white font-bold
    focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)]
    [color-scheme:dark]
    [&::-webkit-calendar-picker-indicator]:absolute 
    [&::-webkit-calendar-picker-indicator]:right-0
    [&::-webkit-calendar-picker-indicator]:w-full
    [&::-webkit-calendar-picker-indicator]:h-full
    [&::-webkit-calendar-picker-indicator]:opacity-0 
    [&::-webkit-calendar-picker-indicator]:cursor-pointer
    [&::-webkit-calendar-picker-indicator]:z-10
  `;

  const labelClasses = "block text-[10px] font-black uppercase text-white/40 tracking-widest mb-2";

  if (startCollapsed && !isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2.5rem] shadow-2xl flex items-center justify-center gap-3 hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 transition-all text-white font-black uppercase tracking-widest text-sm group"
      >
        <span className="text-red-500 text-xl group-hover:scale-125 transition-transform drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]">➕</span>
        Initialize Subtask
      </button>
    );
  }

  const formContent = (
    <form action={dispatch} className="space-y-6 w-full relative">
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="projectId" value={projectId} />

      {isEdit && (
        <>
          <input type="hidden" name="id" value={initialSubtask!.id} />
          <input type="hidden" name="assignedById" value={initialSubtask!.assignedById ?? ""} />
        </>
      )}

      <div className="flex flex-col items-center justify-center mb-10 text-center relative">
        {startCollapsed && (
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="absolute right-0 top-0 text-white/40 hover:text-red-500 transition-colors p-2 text-lg"
          >
            ✖
          </button>
        )}

        <h2 className="text-2xl font-black uppercase tracking-widest text-white mt-2 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
          {isEdit ? "Reconfigure Subtask" : "Subtask Initialization"}
        </h2>
        <div className="flex items-center gap-3 mt-3">
          <span className="h-[2px] w-6 bg-red-500 rounded-full"></span>
          <p className="text-[10px] text-white/40 font-black uppercase tracking-widest">
            Parent Node: <span className="text-white italic">{taskName}</span>
          </p>
          <span className="h-[2px] w-6 bg-red-500 rounded-full"></span>
        </div>
      </div>

      {state.message && (
        <div className={`p-4 mb-8 text-center rounded-2xl border text-[10px] font-black uppercase tracking-widest ${state.message.startsWith("Error") ? "bg-red-500/10 border-red-500/50 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]" : "bg-emerald-500/10 border-emerald-500/50 text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]"}`}>
          {state.message}
        </div>
      )}

      <div>
        <label className={labelClasses}>Subtask Designation <span className="text-red-500">*</span></label>
        <input type="text" name="name" required defaultValue={initialSubtask?.name || ""} className={inputClasses} placeholder="ENTER SUBTASK TITLE" />
      </div>

      <div>
        <label className={labelClasses}>Objective Brief</label>
        <textarea name="description" rows={3} defaultValue={initialSubtask?.description || ""} className={`${inputClasses} min-h-[100px]`} placeholder="BRIEF SUBTASK DETAILS..." />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label className={labelClasses}>Assign Operator <span className="text-red-500">*</span></label>
          <div className="relative">
            <select name="assignedToId" required defaultValue={defaultAssignedToId} className={`${inputClasses} pr-14 appearance-none cursor-pointer`}>
              <option value="" disabled className="text-white/40">SELECT ASSIGNEE</option>
              {filteredAssignees.map((user) => (
                <option key={user.id} value={user.id} className="bg-black text-white p-2">{user.name} ({user.role})</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
              <svg className="fill-current h-4 w-4 mt-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
            </div>
          </div>
        </div>

        <div className="relative group">
          <label className={labelClasses}>Deadline</label>
          <div className="relative">
            <input type="date" name="endDate" min={minTaskDate} max={maxTaskDate} defaultValue={formatDate(initialSubtask?.endDate)} className={`${inputClasses} pr-14`} />
            <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-40 group-focus-within:text-red-500 group-focus-within:opacity-100 transition-all pointer-events-none mt-0.5">
              <MindzedCalendarIcon className="h-5 w-5" />
            </div>
          </div>
          {(minTaskDate || maxTaskDate) && (
            <p className="text-[9px] text-red-500 font-bold uppercase tracking-widest mt-2 text-center drop-shadow-[0_0_10px_rgba(239,68,68,0.2)]">
              Valid Window: {minTaskDate ? new Date(minTaskDate).toLocaleDateString("en-GB") : "Any"} TO {maxTaskDate ? new Date(maxTaskDate).toLocaleDateString("en-GB") : "Any"}
            </p>
          )}
        </div>
      </div>

      {isEdit && (
        <div className="border-t border-white/10 pt-6 mt-6 space-y-6">
          <div>
            <label className={labelClasses}>Op Status <span className="text-red-500">*</span></label>
            <div className="relative">
              <select name="status" required defaultValue={initialSubtask?.status} className={`${inputClasses} pr-14 appearance-none cursor-pointer`}>
                {Object.values(TaskStatus).map((status) => (
                  <option key={status} value={status} className="bg-black text-white">{status.replace('_', ' ')}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
                <svg className="fill-current h-4 w-4 mt-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
              </div>
            </div>
          </div>
          <div>
            <label className={labelClasses}>Status Remarks</label>
            <textarea name="statusReason" rows={2} defaultValue={initialSubtask?.statusReason || ""} placeholder="REASON FOR CURRENT STATUS..." className={inputClasses} />
          </div>
        </div>
      )}

      <div className="pt-6 mt-4">
        <button type="submit" className="w-full py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-xs transition-all duration-300 text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1 cursor-pointer">
          {isEdit ? "Update Parameters" : "Initialize Subtask"}
        </button>
      </div>
    </form>
  );

  if (startCollapsed && isOpen) {
    return (
      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 md:p-8 rounded-[2.5rem] shadow-2xl relative transition-all hover:border-white/10">
        {formContent}
      </div>
    );
  }

  return formContent;
}