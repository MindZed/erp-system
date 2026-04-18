"use client";

import { useActionState, useEffect } from "react";
import toast from "react-hot-toast";
import { createTask, updateTask } from "@/actions/project/project.actions";
import { TaskStatus } from "@prisma/client";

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
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (state.message) {
      if (state.message.startsWith("Error")) toast.error(state.message);
      else toast.success(state.message);
    }
  }, [state.message]);

  // ✅ FORMAT BOTH LIMITS FOR HTML
  const minProjectDate = projectStartDate
    ? new Date(projectStartDate).toISOString().split("T")[0]
    : undefined;
  const maxProjectDate = projectEndDate
    ? new Date(projectEndDate).toISOString().split("T")[0]
    : undefined;

  return (
    <form action={dispatch} className="space-y-6 w-full">
      <div className="flex flex-col items-center justify-center mb-10 text-center">
        <h2 className="text-2xl font-black uppercase tracking-widest text-white">
          {isEdit ? "Reconfigure Task" : "Task Initialization"}
        </h2>
        <div className="flex items-center gap-3 mt-3">
          <span className="h-0.5 w-6 bg-primaryRed rounded-full"></span>
          <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest">
            Operation: <span className="text-white italic">{projectName}</span>
          </p>
          <span className="h-0.5 w-6 bg-primaryRed rounded-full"></span>
        </div>
      </div>

      {state.message && (
        <div
          className={`p-4 mb-8 text-center rounded-xl border text-[10px] font-black uppercase tracking-widest ${
            state.message.startsWith("Error")
              ? "bg-red-900/10 border-red-500/50 text-red-500"
              : "bg-green-900/10 border-green-500/50 text-green-500"
          }`}
        >
          {state.message}
        </div>
      )}

      <div>
        <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
          Designation <span className="text-primaryRed">*</span>
        </label>
        <input
          type="text"
          name="name"
          required
          defaultValue={initialTask?.name || ""}
          className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm"
          placeholder="ENTER TASK TITLE"
        />
      </div>

      <div>
        <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
          Objective Brief
        </label>
        <textarea
          name="description"
          rows={3}
          defaultValue={initialTask?.description || ""}
          className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm min-h-[100px]"
          placeholder="BRIEF TASK DETAILS..."
        />
      </div>

      <div>
        <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
          Assign Operators <span className="text-primaryRed">*</span>
        </label>
        <select
          name="assignedUserIds"
          multiple
          required
          defaultValue={initialTask?.assignedUserIds || []}
          className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm h-40"
          style={{ colorScheme: "dark" }}
        >
          {assignees.map((user) => (
            <option
              key={user.id}
              value={user.id}
              className="p-2 mb-1 rounded hover:bg-primaryRed/20 uppercase text-xs font-bold tracking-wider"
            >
              {user.name} ({user.role})
            </option>
          ))}
        </select>
        <p className="text-[9px] text-zGrey-3 font-bold uppercase tracking-widest mt-2">
          Hold <span className="text-white">CTRL</span> (Windows) or{" "}
          <span className="text-white">CMD</span> (Mac) to select multiple
          operators.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
            Commencement Date
          </label>
          <input
            type="date"
            name="startDate"
            defaultValue={
              initialTask?.startDate
                ? new Date(initialTask.startDate).toISOString().split("T")[0]
                : ""
            }
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm"
            style={{ colorScheme: "dark" }}
          />
        </div>
        <div>
          <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
            Deadline
          </label>
          <input
            type="date"
            name="endDate"
            min={today} // ⬅️ restrict past dates
            defaultValue={
              initialTask?.endDate
                ? new Date(initialTask.endDate).toISOString().split("T")[0]
                : ""
            }
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm"
            style={{ colorScheme: "dark" }}
          />
        </div>
      </div>

      {/* ℹ️ DATE BOUNDS HELPER TEXT */}
      {(minProjectDate || maxProjectDate) && (
        <p className="text-[9px] text-primaryRed font-bold uppercase tracking-widest mt-2 text-center">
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
        <div className="border-t border-zGrey-2 pt-6 mt-6 space-y-6">
          <div>
            <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
              Op Status <span className="text-primaryRed">*</span>
            </label>
            <select
              name="status"
              required
              defaultValue={initialTask?.status || TaskStatus.PENDING}
              className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-xs font-black uppercase tracking-widest"
              style={{ colorScheme: "dark" }}
            >
              {Object.values(TaskStatus).map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
              Status Remarks
            </label>
            <textarea
              name="statusReason"
              rows={2}
              defaultValue={initialTask?.statusReason || ""}
              placeholder="REASON FOR CURRENT STATUS..."
              className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm"
            />
          </div>
        </div>
      )}

      <div className="pt-6 mt-4">
        <button
          type="submit"
          className="w-full py-4 rounded-xl font-black uppercase tracking-widest text-xs transition-all duration-300 text-white bg-primaryRed hover:bg-red-700 shadow-lg shadow-primaryRed/20"
        >
          {isEdit ? "Update Parameters" : "Initialize Task"}
        </button>
      </div>
    </form>
  );
}
