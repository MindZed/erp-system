"use client";

import { useActionState, useEffect } from "react";
import toast from "react-hot-toast";
import { bulkCreateTasks } from "@/actions/project/project.actions";

type Assignee = { id: string; name: string; role: string };

interface BulkTaskCreatePanelProps {
  projectId: string;
  assignees: Assignee[];
}

const initialState = { message: "" };

export default function BulkTaskCreatePanel({ projectId, assignees }: BulkTaskCreatePanelProps) {
  const [state, dispatch] = useActionState(bulkCreateTasks.bind(null, projectId), initialState);

  useEffect(() => {
    if (!state.message) return;
    if (state.message.startsWith("Error")) toast.error(state.message);
    else toast.success(state.message);
  }, [state.message]);

  return (
    <div id="bulk-init" className="bg-zGrey-1 border border-zGrey-2 rounded-2xl shadow-2xl overflow-hidden">
      <div className="px-6 py-5 border-b border-zGrey-2 bg-zBlack/30">
        <h3 className="text-sm font-black uppercase tracking-widest text-white">Bulk Task Initialization</h3>
        <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest mt-1">
          One task per line. Optional: <span className="text-white font-mono">TASK | YYYY-MM-DD | YYYY-MM-DD</span>
        </p>
      </div>

      <form action={dispatch} className="p-6 space-y-5">
        {state.message && (
          <div
            className={`p-3 rounded-xl border text-[10px] font-black uppercase tracking-widest text-center ${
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
            Operators <span className="text-primaryRed">*</span>
          </label>
          <select
            name="assignedUserIds"
            multiple
            required
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm h-36"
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
            Hold <span className="text-white">CTRL</span> to select multiple.
          </p>
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase text-zGrey-3 tracking-widest mb-2">
            Tasks <span className="text-primaryRed">*</span>
          </label>
          <textarea
            name="bulkTasks"
            required
            rows={10}
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-sm font-mono"
            placeholder={
              "Design Database | 2026-04-19 | 2026-04-22\nBuild API | 2026-04-23 | 2026-04-28\nQA & Handover | 2026-04-29 | 2026-05-02"
            }
          />
          <p className="text-[9px] text-zGrey-3 font-bold uppercase tracking-widest mt-2">
            Tip: You can also write just the task name on each line.
          </p>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl font-black uppercase tracking-widest text-xs transition-all duration-300 text-white bg-primaryRed hover:bg-red-700 shadow-lg shadow-primaryRed/20"
        >
          Initialize Batch
        </button>
      </form>
    </div>
  );
}
