import prisma from "@/lib/prisma";
import Link from "next/link";
import ProjectNotificationBar from "../components/ProjectNotificationBar";
import { BasilAdd, MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import { UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import React from "react";
import TaskRowClient from "./components/TaskRowClient";
import ProjectGanttChart from "./components/ProjectGanttChart";
import BillingOverviewPanel from "./components/BillingOverviewPanel";
import ExternalDependenciesPanel from "./components/ExternalDependenciesPanel";
import { formatCurrency } from "@/lib/currency";

export default async function ProjectDetailPage(props: any) {
  const { projectId } = await props.params;
  const resolvedSearchParams = await props.searchParams;
  const { status, name, message, action } = resolvedSearchParams || {};

  if (!projectId || typeof projectId !== "string") redirect("/dashboard/projects");

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const userRole = (session.user as any).role as UserRole;
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  const projectStatusStyles: Record<string, string> = {
    PENDING: "border-white/10 text-white/40 bg-black/40",
    ACTIVE: "border-blue-500/30 text-blue-400 bg-blue-500/10 shadow-[0_0_10px_rgba(59,130,246,0.1)]",
    COMPLETED: "border-emerald-500/30 text-emerald-400 bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.1)]",
    ON_HOLD: "border-amber-500/30 text-amber-400 bg-amber-500/10 shadow-[0_0_10px_rgba(245,158,11,0.1)]",
    DELAYED: "border-orange-500/30 text-orange-400 bg-orange-500/10 shadow-[0_0_10px_rgba(249,115,22,0.1)]",
    CANCELLED: "border-red-500/30 text-red-400 bg-red-500/10 shadow-[0_0_10px_rgba(239,68,68,0.1)]",
  };

  const taskStatusStyles: Record<string, string> = {
    PENDING: "border-white/10 text-white/40 bg-black/40",
    IN_PROGRESS: "border-blue-500/30 text-blue-400 bg-blue-500/10 shadow-[0_0_10px_rgba(59,130,246,0.1)]",
    COMPLETED: "border-emerald-500/30 text-emerald-400 bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.1)]",
    ON_HOLD: "border-amber-500/30 text-amber-400 bg-amber-500/10 shadow-[0_0_10px_rgba(245,158,11,0.1)]",
  };

  const priorityColors: Record<string, string> = {
    LOW: "text-white/40",
    MEDIUM: "text-blue-400",
    HIGH: "text-orange-400",
    URGENT: "text-red-500 animate-pulse drop-shadow-[0_0_10px_rgba(239,68,68,0.4)]",
  };

  const projectRaw = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      description: true,
      progress: true,
      status: true,
      statusReason: true,
      priority: true,
      startDate: true,
      endDate: true,
      isArchived: true,
      deleteReason: true,
      deletedAt: true,
      budgetAmount: true,
      currency: true,
      manager: { select: { id: true, name: true } },
      client: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      tasks: {
        where: { isArchived: false },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          statusReason: true,
          startDate: true,
          endDate: true,
          updatedAt: true,
          price: true,
          invoiceId: true,
          members: { select: { user: { select: { id: true, name: true } } } },
          createdBy: { select: { id: true, name: true } },
          subtasks: {
            where: { isArchived: false },
            orderBy: { createdAt: "asc" },
            select: {
              id: true, name: true, description: true, status: true, endDate: true, updatedAt: true,
              assignedTo: { select: { id: true, name: true } },
              createdBy: { select: { id: true, name: true } },
            },
          },
        },
      },
      invoices: true,
      externalDependencies: {
        where: { isArchived: false },
      },
    },
  });

  const project = projectRaw as any;

  if (!project) {
    return (
      <div className="p-8 text-red-500 bg-transparent min-h-screen selection:bg-red-500/30 flex flex-col items-center justify-center">
        <h1 className="text-3xl font-black uppercase mb-4 tracking-widest drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Error: Project Missing</h1>
        <Link href="/dashboard/projects" className="text-white/40 hover:text-white transition-colors text-sm uppercase font-bold tracking-widest flex items-center gap-2 group">
          <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" /> Back to Registry
        </Link>
      </div>
    );
  }

  const canManageTasks = isManagerOrAdmin && !project.isArchived;

  const employeeTasks = userRole === UserRole.EMPLOYEE
    ? project.tasks.filter((task: any) =>
        task.members.some((m: any) => m.user.id === userId) ||
        task.subtasks.some((st: any) => st.assignedTo?.id === userId)
      )
    : project.tasks;

  const displayedTasks = employeeTasks;
  
  const totalQuoted = project.budgetAmount || project.tasks.reduce((sum: number, t: any) => sum + (t.price || 0), 0);
  const totalBilled = project.tasks.filter((t: any) => t.invoiceId).reduce((sum: number, t: any) => sum + (t.price || 0), 0);
  const totalUnbilled = project.tasks.filter((t: any) => !t.invoiceId && t.price).reduce((sum: number, t: any) => sum + (t.price || 0), 0);

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen text-white selection:bg-red-500/30">

      <Link
        href={project.isArchived ? "/dashboard/projects/archive" : "/dashboard/projects"}
        className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest mb-6 group w-fit"
      >
        <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
        {project.isArchived ? "Back to Archives" : "Back to Directory"}
      </Link>

      {project.isArchived && (
        <div className="mb-8 bg-red-500/10 border border-red-500/30 p-6 rounded-[2rem] flex flex-col md:flex-row items-start md:items-center justify-between shadow-[0_0_30px_rgba(239,68,68,0.15)] gap-4 backdrop-blur-xl">
          <div className="flex items-start md:items-center gap-4">
            <span className="text-3xl drop-shadow-[0_0_15px_rgba(239,68,68,0.4)]">⚠️</span>
            <div>
              <h2 className="text-red-500 font-black uppercase tracking-widest text-sm drop-shadow-[0_0_10px_rgba(239,68,68,0.2)]">Archived Perimeter</h2>
              <p className="text-white/40 text-[10px] mt-1 font-mono uppercase tracking-widest">
                Terminated <span className="text-white font-bold">{new Date(project.deletedAt).toLocaleDateString("en-GB")}</span>
                {project.deleteReason && <> | RSN: <span className="text-red-400">&quot;{project.deleteReason}&quot;</span></>}
              </p>
            </div>
          </div>
          <div className="px-4 py-2 bg-red-500/20 border border-red-500/50 text-red-500 text-[10px] font-black rounded uppercase tracking-widest shadow-[0_0_15px_rgba(239,68,68,0.2)]">
            Read Only
          </div>
        </div>
      )}

      {/* --- HEADER --- */}
      <header className="mb-10 flex flex-col md:flex-row justify-between items-start gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
            {project.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <span className="h-0.5 w-8 bg-red-500/50" />
            <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">
              Client <span className="text-white italic ml-1">{project.client?.name ?? "Unknown"}</span>
            </p>
            <span className="h-0.5 w-4 bg-white/10" />
            <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">
              PID <span className="text-white font-mono ml-1">{project.id.slice(-6)}</span>
            </p>
          </div>
        </div>

        <div className="bg-[#131313]/80 backdrop-blur-xl px-8 py-5 rounded-[2rem] border border-white/5 shadow-2xl text-center min-w-[140px]">
          <span className="text-[9px] text-white/40 font-black uppercase block tracking-[0.2em] mb-2">Op Status</span>
          <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded border ${projectStatusStyles[project.status]}`}>
            {project.status.replace('_', ' ')}
          </span>
        </div>
      </header>

      {/* --- PROJECT OVERVIEW MASTER PANEL --- */}
      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 md:p-8 rounded-[2.5rem] shadow-2xl mb-10 transition-all hover:border-white/10">

        <div className="mb-6 flex items-center gap-3">
          <h2 className="text-[10px] text-red-500 font-black uppercase tracking-[0.2em] drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">Project Overview</h2>
        </div>

        {/* --- STATS ROW --- */}
        <div className="flex flex-col md:flex-row bg-black/40 border border-white/10 rounded-2xl mb-8 divide-y md:divide-y-0 md:divide-x divide-white/5 overflow-hidden">
          <div className="flex-1 py-4 px-6 hover:bg-white/5 transition-colors flex flex-col justify-center">
            <span className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-1">Lead / Manager</span>
            <span className="text-sm font-bold text-white truncate">{project.manager?.name ?? "N/A"}</span>
          </div>
          <div className="flex-1 py-4 px-6 hover:bg-white/5 transition-colors flex flex-col justify-center">
            <span className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-1">Priority</span>
            <span className={`text-sm font-bold tracking-wide ${priorityColors[project.priority]}`}>
              {project.priority}
            </span>
          </div>
          <div className="flex-1 py-4 px-6 hover:bg-white/5 transition-colors flex flex-col justify-center">
            <span className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-1">Timeline</span>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
              <span>{project.startDate ? new Date(project.startDate).toLocaleDateString("en-GB") : "--"}</span>
              <span className="text-red-500 font-normal">→</span>
              <span>{project.endDate ? new Date(project.endDate).toLocaleDateString("en-GB") : "TBD"}</span>
            </div>
          </div>
          {isManagerOrAdmin && (
            <div className="flex-1 py-4 px-6 hover:bg-white/5 transition-colors flex flex-col justify-center">
              <span className="text-[10px] text-emerald-400 font-black uppercase tracking-widest mb-1">Financials ({project.currency || "INR"})</span>
              <div className="flex justify-between items-center text-xs font-bold text-white mb-1">
                <span>Quoted:</span>
                <span className="font-mono">{formatCurrency(totalQuoted, project.currency || "INR")}</span>
              </div>
              <div className="flex justify-between items-center text-xs font-bold text-white/70">
                <span>Unbilled:</span>
                <span className="font-mono">{formatCurrency(totalUnbilled, project.currency || "INR")}</span>
              </div>
            </div>
          )}
          <div className="flex-1 py-4 px-6 hover:bg-white/5 transition-colors flex flex-col justify-center">
            <div className="flex justify-between items-end mb-2">
              <span className="text-[10px] text-white/40 font-black uppercase tracking-widest">Progress</span>
              <span className="text-[10px] font-black text-white">{project.progress ?? 0}%</span>
            </div>
            <div className="w-full bg-black/40 border border-white/10 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-red-600 to-rose-600 h-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(239,68,68,0.5)]"
                style={{ width: `${project.progress ?? 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* --- DESCRIPTION BLOCK --- */}
        <div className="bg-black/20 border border-white/5 p-6 rounded-2xl">
          <span className="text-[10px] text-white/40 font-black uppercase tracking-widest block mb-3 font-mono">Objective Brief</span>
          <p className="text-sm text-white/80 leading-relaxed font-medium">
            {project.description || <span className="italic opacity-50">No objective brief provided.</span>}
          </p>

          {project.statusReason && (
            <div className="mt-5 p-5 bg-black/40 border-l-2 border-red-500 rounded-r-xl shadow-[0_0_15px_rgba(239,68,68,0.05)]">
              <span className="text-[9px] text-red-500 font-black uppercase tracking-[0.2em] block mb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.2)]">Status Remarks</span>
              <p className="text-xs text-white/60 italic font-medium">&quot;{project.statusReason}&quot;</p>
            </div>
          )}
        </div>
      </div>

      {isManagerOrAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <BillingOverviewPanel
            invoices={project.invoices}
            totalQuoted={totalQuoted}
            totalUnbilled={totalUnbilled}
            currency={project.currency || "INR"}
          />
          <ExternalDependenciesPanel
            projectId={project.id}
            userRole={userRole}
            dependencies={project.externalDependencies || []}
          />
        </div>
      )}

      {/* --- TIMELINE (GANTT) --- */}
      <div className="mt-8 mb-12 relative z-10">
        <ProjectGanttChart
          tasks={displayedTasks}
          projectStartDate={project.startDate}
          projectEndDate={project.endDate}
        />
      </div>

      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      {/* --- TASK LIST HEADER --- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 mt-16 border-b border-white/10 pb-6 gap-6">
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tight text-white">
            {userRole === UserRole.EMPLOYEE ? `My Assignments` : `Mission Tasks`}
          </h2>
          <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mt-2">
            Total Logs: <span className="text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.4)]">{displayedTasks.length}</span>
          </p>
        </div>

        {canManageTasks && (
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={`/dashboard/projects/${project.id}/new`}
              className="bg-black/40 backdrop-blur-md border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/80 py-3.5 px-6 rounded-xl hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(0,0,0,0.2)]"
            >
              <BasilAdd className="h-4 w-4" /> Initialize Task
            </Link>

            <Link
              href={`/dashboard/projects/${project.id}/new?mode=bulk`}
              className="bg-black/40 backdrop-blur-md border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/80 py-3.5 px-6 rounded-xl hover:border-white/30 hover:text-white transition-all shadow-[0_0_15px_rgba(0,0,0,0.2)]"
            >
              Bulk Initialize
            </Link>
          </div>
        )}
      </div>

      {/* --- TASK TABLE --- */}
      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 shadow-2xl overflow-hidden rounded-[2rem]">
        {displayedTasks.length === 0 ? (
          <p className="p-12 text-center text-white/40 text-[10px] font-black uppercase tracking-widest italic">
            {userRole === UserRole.EMPLOYEE
              ? "No active assignments detected."
              : "No tasks initialized for this project."}
          </p>
        ) : (
          <table className="min-w-full">
            <thead className="bg-black/40 text-[10px] text-white/40 uppercase font-black tracking-widest border-b border-white/10">
              <tr>
                <th className="px-6 py-5 text-left">Task Designation</th>
                <th className="px-6 py-5 text-left">Operators</th>
                <th className="px-6 py-5 text-left">Condition</th>
                {isManagerOrAdmin && <th className="px-6 py-5 text-left">Billing ({project.currency || "INR"})</th>}
                <th className="px-6 py-5 text-left">Author</th>
                <th className="px-6 py-5 text-left">Last Sync</th>
                <th className="px-6 py-5 text-center">Execute</th>
              </tr>
            </thead>

            {/* We don't wrap with motion.tbody here because TaskRowClient returns motion.tr and handles its own variants, or we can use AnimatePresence inside TaskRowClient. Actually, we should probably stagger it but since we used direct variants without stagger parent, let's keep it simple for now, the spring animations will work. */}
            <tbody className="divide-y divide-white/5">
              {displayedTasks.map((task: any) => (
                <TaskRowClient
                  key={task.id}
                  task={{
                    ...task,
                    assignedUsers: task.members.map((m: any) => m.user),
                  }}
                  projectId={project.id}
                  userId={userId}
                  userRole={userRole}
                  isManagerOrAdmin={isManagerOrAdmin && !project.isArchived}
                  taskStatusStyles={taskStatusStyles}
                  currency={project.currency || "INR"}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}