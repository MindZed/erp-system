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
  const [state, dispatch] = useActionState(bulkCreateTasks.bind(null, projectId), initialState);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);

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
          One task per line. Optional: <span className="text-white font-mono">TASK | DD-MM-YYYY | DD-MM-YYYY</span>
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
          <div className="flex flex-wrap gap-2 mb-2 p-3 min-h-[50px] bg-zBlack border border-zGrey-2 rounded-xl">
            {selectedAssignees.length === 0 && (
              <span className="text-xs text-zGrey-3 italic my-auto">No operators selected...</span>
            )}
            {selectedAssignees.map(id => {
              const user = assignees.find(a => a.id === id);
              if (!user) return null;
              return (
                <div key={id} className="flex items-center gap-2 bg-primaryRed/20 border border-primaryRed/50 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider">
                  <span>{user.name}</span>
                  <button type="button" onClick={() => setSelectedAssignees(prev => prev.filter(x => x !== id))} className="text-primaryRed hover:text-white transition-colors">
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
                    isSelected ? 'bg-primaryRed text-white border-primaryRed hidden' : 'bg-zBlack text-zGrey-3 border-zGrey-2 hover:border-primaryRed hover:text-primaryRed'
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
              "Design Database | 19-04-2026 | 22-04-2026\nBuild API | 23-04-2026 | 28-04-2026\nQA & Handover | 29-04-2026 | 02-05-2026"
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
