"use client";

import { useActionState, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { createTask, updateTask } from "@/actions/project/project.actions";
import { TaskStatus } from "@prisma/client";
import { MindzedCalendarIcon } from "@/app/components/Svgs/svgs";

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
  currentUserId,
  projectStartDate,
  projectEndDate,
  initialTask,
}: TaskFormProps) {
  const isEdit = !!initialTask;

  const actionHandler = isEdit
    ? updateTask.bind(null, initialTask!.id, projectId)
    : createTask.bind(null, projectId);

  const [state, dispatch] = useActionState(actionHandler, initialState);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>(initialTask?.assignedUserIds || []);
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (state.message) {
      if (state.message.startsWith("Error")) toast.error(state.message);
      else toast.success(state.message);
    }
  }, [state.message]);

  const minProjectDate = projectStartDate
    ? new Date(projectStartDate).toISOString().split("T")[0]
    : undefined;
  const maxProjectDate = projectEndDate
    ? new Date(projectEndDate).toISOString().split("T")[0]
    : undefined;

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

  return (
    <form action={dispatch} className="space-y-6 w-full">
      <div className="flex flex-col items-center justify-center mb-10 text-center">
        <h2 className="text-2xl md:text-3xl font-black uppercase tracking-widest text-white">
          {isEdit ? "Reconfigure Task" : "Task Initialization"}
        </h2>
        <div className="flex items-center gap-3 mt-3">
          <span className="h-0.5 w-6 bg-red-500 rounded-full"></span>
          <p className="text-[10px] text-white/40 font-black uppercase tracking-widest">
            Operation: <span className="text-white italic">{projectName}</span>
          </p>
          <span className="h-0.5 w-6 bg-red-500 rounded-full"></span>
        </div>
      </div>

      {state.message && (
        <div
          className={`p-4 mb-8 text-center rounded-2xl border text-[10px] font-black uppercase tracking-widest ${
            state.message.startsWith("Error")
              ? "bg-red-500/10 border-red-500/50 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
              : "bg-emerald-500/10 border-emerald-500/50 text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
          }`}
        >
          {state.message}
        </div>
      )}

      <div>
        <label className={labelClasses}>
          Designation <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          name="name"
          required
          defaultValue={initialTask?.name || ""}
          className={inputClasses}
          placeholder="ENTER TASK TITLE"
        />
      </div>

      <div>
        <label className={labelClasses}>
          Objective Brief
        </label>
        <textarea
          name="description"
          rows={3}
          defaultValue={initialTask?.description || ""}
          className={`${inputClasses} min-h-[100px]`}
          placeholder="BRIEF TASK DETAILS..."
        />
      </div>

      <div>
        <label className={labelClasses}>
          Assign Members <span className="text-red-500">*</span>
        </label>
        
        <div className="flex flex-wrap gap-2 mb-3 p-3 min-h-[50px] bg-black/40 border border-white/10 rounded-2xl backdrop-blur-md">
          {selectedAssignees.length === 0 && (
            <span className="text-xs text-white/20 italic my-auto px-2">No operators selected...</span>
          )}
          {selectedAssignees.map(id => {
            const user = assignees.find(a => a.id === id);
            if (!user) return null;
            return (
              <div key={id} className="flex items-center gap-2 bg-red-500/20 border border-red-500/50 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-[0_0_10px_rgba(239,68,68,0.2)]">
                <span>{user.name}</span>
                <button type="button" onClick={() => setSelectedAssignees(prev => prev.filter(x => x !== id))} className="text-red-400 hover:text-white transition-colors">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          {assignees.map((user) => {
            const isSelected = selectedAssignees.includes(user.id);
            return (
              <button
                key={user.id}
                type="button"
                onClick={() => setSelectedAssignees(prev => isSelected ? prev.filter(x => x !== user.id) : [...prev, user.id])}
                className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all border ${
                  isSelected ? 'hidden' : 'bg-black/40 text-white/40 border-white/10 hover:border-red-500 hover:text-red-500 hover:bg-red-500/10'
                }`}
              >
                + {user.name}
              </button>
            );
          })}
        </div>

        {/* Hidden inputs for form submission */}
        {selectedAssignees.map(id => (
          <input key={`hidden-${id}`} type="hidden" name="assignedUserIds" value={id} />
        ))}
        {selectedAssignees.length === 0 && (
           <input type="hidden" name="assignedUserIds" value="" required />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="relative group">
          <label className={labelClasses}>
            Commencement Date
          </label>
          <div className="relative">
            <input
              type="date"
              name="startDate"
              defaultValue={
                initialTask?.startDate
                  ? new Date(initialTask.startDate).toISOString().split("T")[0]
                  : ""
              }
              className={`${inputClasses} pr-14`}
            />
            <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-40 group-focus-within:text-red-500 group-focus-within:opacity-100 transition-all pointer-events-none mt-0.5">
              <MindzedCalendarIcon className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="relative group">
          <label className={labelClasses}>
            Deadline
          </label>
          <div className="relative">
            <input
              type="date"
              name="endDate"
              min={today}
              defaultValue={
                initialTask?.endDate
                  ? new Date(initialTask.endDate).toISOString().split("T")[0]
                  : ""
              }
              className={`${inputClasses} pr-14`}
            />
            <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-40 group-focus-within:text-red-500 group-focus-within:opacity-100 transition-all pointer-events-none mt-0.5">
              <MindzedCalendarIcon className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="group">
        <label className={labelClasses}>
          Task Price (₹) <span className="opacity-50 lowercase font-normal">(Billing Amount)</span>
        </label>
        <div className="relative">
          <span className="absolute left-4 top-4 text-white/40 font-bold">₹</span>
          <input
            type="number"
            name="price"
            step="0.01"
            min="0"
            defaultValue={initialTask?.price ?? ""}
            className={`${inputClasses} pl-8`}
            placeholder="e.g., 15000"
          />
        </div>
      </div>

      {(minProjectDate || maxProjectDate) && (
        <p className="text-[9px] text-red-500 font-bold uppercase tracking-widest mt-2 text-center drop-shadow-[0_0_10px_rgba(239,68,68,0.2)]">
          Valid Operation Window:{" "}
          {minProjectDate
            ? new Date(minProjectDate).toLocaleDateString("en-GB")
            : "Any"}{" "}
          TO{" "}
          {maxProjectDate
            ? new Date(maxProjectDate).toLocaleDateString("en-GB")
            : "Any"}
        </p>
      )}

      {isEdit && (
        <div className="border-t border-white/10 pt-6 mt-6 space-y-6">
          <div>
            <label className={labelClasses}>
              Op Status <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                name="status"
                required
                defaultValue={initialTask?.status || TaskStatus.PENDING}
                className={`${inputClasses} pr-14 appearance-none cursor-pointer`}
              >
                {Object.values(TaskStatus).map((status) => (
                  <option key={status} value={status} className="bg-black text-white">
                    {status.replace("_", " ")}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
                <svg className="fill-current h-4 w-4 mt-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
              </div>
            </div>
          </div>

          <div>
            <label className={labelClasses}>
              Status Remarks
            </label>
            <textarea
              name="statusReason"
              rows={2}
              defaultValue={initialTask?.statusReason || ""}
              placeholder="REASON FOR CURRENT STATUS..."
              className={inputClasses}
            />
          </div>
        </div>
      )}

      <div className="pt-6 mt-4">
        <button
          type="submit"
          className="w-full py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-xs transition-all duration-300 text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1 cursor-pointer"
        >
          {isEdit ? "Update Parameters" : "Initialize Task"}
        </button>
      </div>
    </form>
  );
}
