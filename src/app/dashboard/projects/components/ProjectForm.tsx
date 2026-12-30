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
import HeroDateRangePicker from "@/app/components/ui/HeroDateRangePicker";
import HeroSelect from "@/app/components/ui/HeroSelect";
import { CURRENCY_OPTIONS } from "@/lib/currency";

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
  executionBudget?: number | null;
  quoteDiscount?: number;
  budgetAmount?: number | null;
  currency?: string;
}

interface UserClientData {
  id: string;
  name: string | null;
  preferredCurrency?: string;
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
              <HeroSelect
                id="clientId"
                name="clientId"
                label="Client / Lead"
                isRequired
                placeholder="Select Client"
                defaultValue={initialProject?.clientId || preSelectedClientId || ""}
                options={clients.map((c: UserClientData) => ({ value: c.id, label: c.name || "Unknown" }))}
              />
            </div>

            <div>
              <HeroSelect
                id="managerId"
                name="managerId"
                label="Operational Manager"
                isRequired
                isDisabled={!isEdit && isManager}
                placeholder="Select Manager"
                defaultValue={defaultManagerId}
                options={managers.map((m: UserClientData) => ({ value: m.id, label: m.name || "Unknown" }))}
              />
            </div>
          </div>
        </div>

        {/* ROADMAP SECTION */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-6 border-b border-white/10 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            Lifecycle & Roadmap
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-1">
              <HeroSelect
                id="priority"
                name="priority"
                label="Execution Priority"
                isRequired
                placeholder="Select Priority"
                defaultValue={initialProject?.priority || Priority.MEDIUM}
                options={Object.values(Priority).map((p) => ({ value: p, label: formatEnum(p) }))}
              />
            </div>

            <div className="md:col-span-1 grid grid-cols-3 gap-3">
              <div className="col-span-1">
                <HeroSelect
                  id="currency"
                  name="currency"
                  label="Currency"
                  isRequired
                  defaultValue={initialProject?.currency || "INR"}
                  options={CURRENCY_OPTIONS}
                />
              </div>
              <div className="col-span-2">
                <label htmlFor="budgetAmount" className={labelClasses}>Agreed price after discount, before tax <span className="opacity-50 lowercase font-normal">(optional)</span></label>
                <input 
                  type="number" 
                  id="budgetAmount" 
                  name="budgetAmount" 
                  step="0.01" 
                  min="0"
                  defaultValue={initialProject?.budgetAmount ?? ""} 
                  className={inputClasses} 
                  placeholder="e.g., 50000" 
                />
              </div>
            </div>

            <label className={labelClasses}>Client discount (added back to show original price)
              <input type="number" min="0" step="0.01" name="quoteDiscount" className={inputClasses} defaultValue={initialProject?.quoteDiscount ?? 0} />
            </label>
            <label className={labelClasses}>Execution budget for staff and expenses
              <input type="number" min="0" step="0.01" name="executionBudget" className={inputClasses} defaultValue={initialProject?.executionBudget ?? ""} placeholder="No AI allocation until set" />
            </label>
            {/* PROJECT TIMELINE */}
            <div className="md:col-span-2">
              <HeroDateRangePicker
                startName="startDate"
                endName="endDate"
                label="Project Timeline (Activation → Target Completion)"
                defaultStart={formatDate(initialProject?.startDate)}
                defaultEnd={formatDate(initialProject?.endDate)}
              />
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
                  <HeroSelect
                    id="status"
                    name="status"
                    label="Current Status"
                    isRequired
                    placeholder="Select Status"
                    defaultValue={initialProject.status}
                    options={Object.values(ProjectStatus).map((s) => ({ value: s, label: formatEnum(s) }))}
                  />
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