"use client";

import { useActionState, useEffect } from "react";
import { ProjectStatus, Priority, UserRole } from "@prisma/client";
import { updateProject, createProject } from "@/actions/project/project.actions";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  MaterialSymbolsArrowBackRounded,
  MindzedCalendarIcon
} from "@/app/components/Svgs/svgs";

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
  budgetAmount?: number | null;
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

  const inputClasses = `
    mt-1 w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl py-4 pl-5 pr-14 text-sm text-white font-bold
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

  const labelClasses = "text-[10px] text-white/40 font-black uppercase tracking-widest mb-1 block";

  return (
    <div className="flex flex-col items-center w-full selection:bg-red-500/30 selection:text-white p-4 md:p-8 bg-transparent min-h-screen">
      {/* --- BRANDED HEADER --- */}
      <div className="w-full max-w-4xl mb-10 flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/10 pb-6 gap-6">
        <div className="flex flex-col border-l-4 border-red-500 pl-6">
          <h1 className="inline-flex flex-wrap items-center gap-3 md:gap-5 text-4xl md:text-5xl font-black uppercase leading-none tracking-tighter text-white">
            <span>{isEdit ? "Update" : "Initialize"}</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              {isEdit ? initialProject.name : "Project"}
            </span>
          </h1>

          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-3">
            {isEdit
              ? "Modifying Lifecycle & Operational Parameters"
              : "Setup Scope, Stakeholders, and Project Leadership"}
          </p>
        </div>

        <Link
          href="/dashboard/projects"
          className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest group pb-1 whitespace-nowrap"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to List
        </Link>
      </div>

      {/* --- FORM BODY --- */}
      <form
        action={dispatch}
        className="w-full max-w-4xl bg-[#131313]/80 backdrop-blur-xl p-6 md:p-10 rounded-[2rem] border border-white/5 shadow-2xl space-y-10 transition-all duration-300 hover:border-white/10"
      >
        {/* IDENTITY SECTION */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            Project Identity
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="name" className={labelClasses}>Project Title <span className="text-red-500">*</span></label>
              <input type="text" id="name" name="name" required defaultValue={initialProject?.name || ""} className={inputClasses} placeholder="e.g., Infrastructure Overhaul" />
            </div>

            <div>
              <label htmlFor="clientId" className={labelClasses}>Client / Lead</label>
              <div className="relative">
                <select
                  id="clientId"
                  name="clientId"
                  required
                  defaultValue={initialProject?.clientId || preSelectedClientId || ""}
                  className={`${inputClasses} appearance-none cursor-pointer`}
                >
                  <option value="" className="bg-black text-white">Select Client</option>
                  {clients.map((c: UserClientData) => (
                    <option key={c.id} value={c.id} className="bg-black text-white">{c.name}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
                  <svg className="fill-current h-4 w-4 mt-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="managerId" className={labelClasses}>Operational Manager</label>
              <div className="relative">
                <select id="managerId" name="managerId" required defaultValue={defaultManagerId} disabled={!isEdit && isManager} className={`${inputClasses} appearance-none cursor-pointer ${!isEdit && isManager ? "opacity-50" : ""}`}>
                  <option value="" className="bg-black text-white">Select Manager</option>
                  {managers.map((m: UserClientData) => (
                    <option key={m.id} value={m.id} className="bg-black text-white">{m.name}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
                  <svg className="fill-current h-4 w-4 mt-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ROADMAP SECTION */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            Lifecycle & Roadmap
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="priority" className={labelClasses}>Execution Priority</label>
              <div className="relative">
                <select id="priority" name="priority" required defaultValue={initialProject?.priority || Priority.MEDIUM} className={`${inputClasses} appearance-none cursor-pointer`}>
                  {Object.values(Priority).map((p) => (
                    <option key={p} value={p} className="bg-black text-white">{formatEnum(p)}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
                  <svg className="fill-current h-4 w-4 mt-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                </div>
              </div>
            </div>

            <div className="md:col-span-1">
              <label htmlFor="budgetAmount" className={labelClasses}>Expected Budget (₹) <span className="opacity-50 lowercase font-normal">(optional)</span></label>
              <div className="relative">
                <span className="absolute left-4 top-4 text-white/40 font-bold">₹</span>
                <input 
                  type="number" 
                  id="budgetAmount" 
                  name="budgetAmount" 
                  step="0.01" 
                  min="0"
                  defaultValue={initialProject?.budgetAmount ?? ""} 
                  className={`${inputClasses} pl-8`} 
                  placeholder="e.g., 50000" 
                />
              </div>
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
                <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-40 group-focus-within:text-red-500 group-focus-within:opacity-100 transition-all pointer-events-none mt-0.5">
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
                <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white opacity-40 group-focus-within:text-red-500 group-focus-within:opacity-100 transition-all pointer-events-none mt-0.5">
                  <MindzedCalendarIcon className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SCOPE SECTION */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            Project Scope & Narrative
          </h3>
          <div className="space-y-6">
            <div>
              <label htmlFor="description" className={labelClasses}>Brief Description</label>
              <textarea id="description" name="description" rows={4} defaultValue={initialProject?.description || ""} className={inputClasses} placeholder="Outline primary objectives..." />
            </div>

            {isEdit && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-black/20 rounded-[1.5rem] border border-white/5">
                <div className="md:col-span-2 mb-2">
                  <p className="text-[9px] font-black text-red-500 uppercase tracking-[0.3em]">Lifecycle Updates</p>
                </div>
                <div>
                  <label htmlFor="status" className={labelClasses}>Current Status</label>
                  <div className="relative">
                    <select id="status" name="status" required defaultValue={initialProject.status} className={`${inputClasses} appearance-none cursor-pointer`}>
                      {Object.values(ProjectStatus).map((s) => (
                        <option key={s} value={s} className="bg-black text-white">{formatEnum(s)}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
                      <svg className="fill-current h-4 w-4 mt-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                    </div>
                  </div>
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
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row gap-6 items-center justify-between">
          <Link href="/dashboard/projects" className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 hover:text-white transition-all">
            Discard Changes
          </Link>

          <button
            type="submit"
            disabled={isPending}
            className="w-full md:w-auto px-16 py-5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-2xl text-xs font-black uppercase tracking-[0.3em] hover:from-red-500 hover:to-rose-500 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:hover:translate-y-0 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] cursor-pointer"
          >
            {isPending ? "Applying Protocols..." : isEdit ? "Update Project Engine" : "Initialize Project"}
          </button>
        </div>
      </form>
    </div>
  );
}