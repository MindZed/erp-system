//src\app\dashboard\projects\components\ProjectForm.tsx

"use client";

import { useActionState, useEffect } from "react";
import { ProjectStatus, Priority, UserRole } from "@prisma/client";
import { updateProject, createProject } from "@/actions/project.actions";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { 
  MaterialSymbolsArrowBackRounded, 
  MindzedCalendarIcon 
} from "@/app/components/Svgs/svgs";

// --- INTERFACES ---
interface ProjectFormData {
  id?: string;
  name: string;
  description: string | null;
  clientId: string;
  managerId: string;
  startDate: string | null;
  endDate: string | null;
  status: ProjectStatus;
  statusReason: string | null;
  priority: Priority;
  progress: number;
}

interface UserClientData {
  id: string;
  name: string | null;
}

interface ProjectFormProps {
  initialProject?: ProjectFormData;
  clients: UserClientData[];
  managers: UserClientData[];
  currentUser: { id: string; role: UserRole };
}

// --- CONSTANTS & HELPERS ---
const initialState = { message: "" };

const formatEnum = (value: string) =>
  value
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

export default function ProjectForm({
  initialProject,
  clients,
  managers,
  currentUser,
}: ProjectFormProps) {
  const searchParams = useSearchParams();
  const isEdit = !!initialProject;
  
  const preSelectedClientId = searchParams.get("clientId");

  const actionWithId = isEdit
    ? updateProject.bind(null, initialProject.id!)
    : createProject;

  const [state, dispatch, isPending] = useActionState(actionWithId, initialState);

  useEffect(() => {
    if (state.message) {
      if (state.message.startsWith("Error")) toast.error(state.message);
      else toast.success(state.message);
    }
  }, [state.message]);

  const isManager = currentUser.role === UserRole.MANAGER;

  const defaultManagerId = isEdit
    ? initialProject.managerId
    : isManager
    ? currentUser.id
    : "";

  const formatDate = (date: string | null | undefined): string => {
    if (!date) return "";
    const d = new Date(date);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
  };

  // --- STYLING (The "Invisible Trigger" Logic) ---
  const inputClasses = `
    mt-1 w-full bg-zBlack border border-zGrey-2 rounded-xl py-4 pl-5 pr-14 text-lg text-white 
    focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3 
    [color-scheme:dark]
    [&::-webkit-calendar-picker-indicator]:absolute 
    [&::-webkit-calendar-picker-indicator]:right-0
    [&::-webkit-calendar-picker-indicator]:w-full
    [&::-webkit-calendar-picker-indicator]:h-full
    [&::-webkit-calendar-picker-indicator]:opacity-0 
    [&::-webkit-calendar-picker-indicator]:cursor-pointer
    [&::-webkit-calendar-picker-indicator]:z-10
  `;
  
  const labelClasses = "text-[10px] text-zGrey-3 font-black uppercase tracking-widest mb-1 block";

  return (
    <div className="flex flex-col items-center w-full selection:bg-primaryRed selection:text-white">
      {/* --- BRANDED HEADER --- */}
      <div className="w-full max-w-4xl mb-10 flex justify-between items-end border-b border-zGrey-2/30 pb-6">
        <div className="flex flex-col border-l-4 border-primaryRed pl-6">
          <h1 className="text-4xl font-black uppercase italic tracking-tighter leading-none text-white">
            {isEdit ? "Update" : "Initialize"}{" "}
            <span className="text-primaryRed">
              {isEdit ? initialProject.name : "Project"}
            </span>
          </h1>
          <p className="text-zGrey-3 text-[10px] font-black uppercase tracking-[0.4em] mt-3">
            {isEdit 
              ? "Modifying Lifecycle & Operational Parameters" 
              : "Setup Scope, Stakeholders, and Project Leadership"}
          </p>
        </div>

        <Link
          href="/dashboard/projects"
          className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-[10px] font-black uppercase tracking-widest group pb-1"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to List
        </Link>
      </div>

      {/* --- FORM BODY --- */}
      <form
        action={dispatch}
        className="w-full max-w-4xl bg-zGrey-1 p-10 rounded-[2.5rem] border border-zGrey-2 shadow-2xl space-y-10"
      >
        {/* IDENTITY SECTION */}
        <div>
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">
            Project Identity
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="name" className={labelClasses}>Project Title <span className="text-primaryRed">*</span></label>
              <input type="text" id="name" name="name" required defaultValue={initialProject?.name || ""} className={inputClasses} placeholder="e.g., Infrastructure Overhaul" />
            </div>

            <div>
              <label htmlFor="clientId" className={labelClasses}>Client / Lead</label>
              <select 
                id="clientId" 
                name="clientId" 
                required 
                defaultValue={initialProject?.clientId || preSelectedClientId || ""} 
                className={inputClasses}
              >
                <option value="" className="bg-zGrey-1">Select Client</option>
                {clients.map((c: UserClientData) => (
                  <option key={c.id} value={c.id} className="bg-zGrey-1">{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="managerId" className={labelClasses}>Operational Manager</label>
              <select id="managerId" name="managerId" required defaultValue={defaultManagerId} disabled={!isEdit && isManager} className={`${inputClasses} ${!isEdit && isManager ? "opacity-50" : ""}`}>
                <option value="" className="bg-zGrey-1">Select Manager</option>
                {managers.map((m: UserClientData) => (
                  <option key={m.id} value={m.id} className="bg-zGrey-1">{m.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ROADMAP SECTION */}
        <div>
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">
            Lifecycle & Roadmap
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="priority" className={labelClasses}>Execution Priority</label>
              <select id="priority" name="priority" required defaultValue={initialProject?.priority || Priority.MEDIUM} className={inputClasses}>
                {Object.values(Priority).map((p) => (
                  <option key={p} value={p} className="bg-zGrey-1">{formatEnum(p)}</option>
                ))}
              </select>
            </div>

            {/* START DATE */}
            <div className="relative group">
              <label htmlFor="startDate" className={labelClasses}>Activation Date</label>
              <div className="relative">
                <input 
                  type="date" 
                  id="startDate" 
                  name="startDate" 
                  defaultValue={formatDate(initialProject?.startDate)} 
                  className={inputClasses} 
                />
                <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-40 group-focus-within:text-primaryRed group-focus-within:opacity-100 transition-all pointer-events-none">
                  <MindzedCalendarIcon className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* END DATE */}
            <div className="relative group">
              <label htmlFor="endDate" className={labelClasses}>Target Completion</label>
              <div className="relative">
                <input 
                  type="date" 
                  id="endDate" 
                  name="endDate" 
                  defaultValue={formatDate(initialProject?.endDate)} 
                  className={inputClasses} 
                />
                <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-40 group-focus-within:text-primaryRed group-focus-within:opacity-100 transition-all pointer-events-none">
                  <MindzedCalendarIcon className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SCOPE SECTION */}
        <div>
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">
            Project Scope & Narrative
          </h3>
          <div className="space-y-6">
            <div>
              <label htmlFor="description" className={labelClasses}>Brief Description</label>
              <textarea id="description" name="description" rows={4} defaultValue={initialProject?.description || ""} className={inputClasses} placeholder="Outline primary objectives..." />
            </div>

            {isEdit && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-zBlack/40 rounded-2xl border border-zGrey-2/50">
                <div className="md:col-span-2 mb-2">
                   <p className="text-[9px] font-black text-primaryRed uppercase tracking-[0.3em]">Lifecycle Updates</p>
                </div>
                <div>
                  <label htmlFor="status" className={labelClasses}>Current Status</label>
                  <select id="status" name="status" required defaultValue={initialProject.status} className={inputClasses}>
                    {Object.values(ProjectStatus).map((s) => (
                      <option key={s} value={s} className="bg-zGrey-1">{formatEnum(s)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="progress" className={labelClasses}>Completion (%)</label>
                  <input type="number" id="progress" name="progress" min="0" max="100" required defaultValue={initialProject.progress} className={inputClasses} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="pt-8 border-t border-zGrey-2 flex flex-col md:flex-row gap-6 items-center justify-between">
           <Link href="/dashboard/projects" className="text-[10px] font-black uppercase tracking-[0.3em] text-zGrey-3 hover:text-white transition-all">
             Discard Changes
           </Link>
           
           <button
            type="submit"
            disabled={isPending}
            className="w-full md:w-auto px-16 py-5 bg-primaryRed text-white rounded-2xl text-xs font-black uppercase tracking-[0.3em] hover:bg-red-700 transition-all disabled:opacity-50 shadow-xl shadow-primaryRed/20"
          >
            {isPending ? "Applying Protocols..." : isEdit ? "Update Project Engine" : "Initialize Project"}
          </button>
        </div>
      </form>
    </div>
  );
}