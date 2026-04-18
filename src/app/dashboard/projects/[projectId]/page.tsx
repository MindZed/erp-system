// src/app/dashboard/projects/[projectId]/page.tsx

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

type Props = {
  params?: Promise<{ projectId?: string }>;
  searchParams?: Promise<{ [key: string]: string | undefined }>;
};

export default async function ProjectDetailPage({ params, searchParams }: Props) {
  const resolvedParams = params ? await params : {};
  const projectId = resolvedParams.projectId;

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const { status, name, message, action } = resolvedSearchParams;

  if (!projectId || typeof projectId !== "string") redirect("/dashboard/projects");

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const userRole = (session.user as any).role as UserRole;

  // RBAC GROUPS
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  // Format helper
  const formatEnum = (value: string) =>
    value
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

  // UPDATED: Modern Outline Badges for Status
  const projectStatusStyles: Record<string, string> = {
    PENDING: "border-gray-500 text-gray-400 bg-gray-500/10",
    ACTIVE: "border-blue-500 text-blue-400 bg-blue-500/10",
    COMPLETED: "border-green-500 text-green-400 bg-green-500/10",
    ON_HOLD: "border-orange-500 text-orange-400 bg-orange-500/10",
    DELAYED: "border-yellow-500 text-yellow-400 bg-yellow-500/10",
    CANCELLED: "border-red-500 text-red-400 bg-red-500/10",
  };

  const taskStatusStyles: Record<string, string> = {
    PENDING: "border-gray-500 text-gray-400 bg-gray-500/10",
    IN_PROGRESS: "border-blue-500 text-blue-400 bg-blue-500/10",
    COMPLETED: "border-green-500 text-green-400 bg-green-500/10",
    ON_HOLD: "border-orange-500 text-orange-400 bg-orange-500/10",
  };

  const priorityColors: Record<string, string> = {
    LOW: "text-green-500",
    MEDIUM: "text-blue-400",
    HIGH: "text-orange-400",
    URGENT: "text-primaryRed animate-pulse",
  };

  // Fetch project + tasks + subtasks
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
      // ✅ ARCHIVE FIELDS
      isArchived: true,
      deleteReason: true,
      deletedAt: true,
      manager: { select: { id: true, name: true } },
      client: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },

      tasks: {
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
          members: {
            select: {
              user: {
                select: { id: true, name: true },
              },
            },
          },
          createdBy: { select: { id: true, name: true } },
          subtasks: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              name: true,
              description: true,
              status: true,
              endDate: true,
              updatedAt: true,
              assignedTo: { select: { id: true, name: true } },
              createdBy: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  const project = projectRaw as any;

  if (!project) {
    return (
      <div className="p-8 text-primaryRed bg-zBlack min-h-screen">
        <h1 className="text-3xl font-black uppercase mb-4 tracking-widest">Error: Project Missing</h1>
        <Link href="/dashboard/projects" className="text-zGrey-3 hover:text-white transition-colors text-sm uppercase font-bold tracking-widest">
          ← Back to Registry
        </Link>
      </div>
    );
  }

  const canManageTasks = isManagerOrAdmin && !project.isArchived;

  // Employee sees only their tasks or subtasks
  const employeeTasks =
    userRole === UserRole.EMPLOYEE
      ? project.tasks.filter(
        (task: any) =>
          task.members.some((m: any) => m.user.id === userId) ||
          task.subtasks.some((st: any) => st.assignedTo?.id === userId)
      )
      : project.tasks;

  const displayedTasks = employeeTasks;

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white">

      {/* ✅ DYNAMIC BACK BUTTON */}
      <Link
        href={project.isArchived ? "/dashboard/projects/archive" : "/dashboard/projects"}
        className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-[10px] font-black uppercase tracking-widest mb-2 group w-fit"
      >
        <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
        {project.isArchived ? "Back to Archives" : "Back to Directory"}
      </Link>

      {/* ✅ ARCHIVE WARNING BANNER */}
      {project.isArchived && (
        <div className="mb-8 bg-primaryRed/10 border border-primaryRed/30 p-6 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between shadow-2xl gap-4">
          <div className="flex items-start md:items-center gap-4">
            <span className="text-3xl drop-shadow-md">⚠️</span>
            <div>
              <h2 className="text-primaryRed font-black uppercase tracking-widest text-sm">Archived Perimeter</h2>
              <p className="text-zGrey-3 text-xs mt-1 font-mono uppercase tracking-wide">
                Terminated <span className="text-white font-bold">{new Date(project.deletedAt).toLocaleDateString("en-GB")}</span>
                {project.deleteReason && <> | RSN: <span className="text-primaryRed">
                  &quot;{project.deleteReason}&quot;
                </span></>}
              </p>
            </div>
          </div>
          <div className="px-4 py-2 bg-primaryRed/20 border border-primaryRed/50 text-primaryRed text-[10px] font-black rounded uppercase tracking-widest">
            Read Only
          </div>
        </div>
      )}

      {/* --- HEADER --- */}
      <header className="mb-4 flex flex-col md:flex-row justify-between items-start gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-black uppercase text-white leading-[0.9] tracking-tight">
            {project.name}
          </h1>
          <div className="flex items-center gap-3 mt-4">
            <span className="h-0.5 w-8 bg-primaryRed" />
            <p className="text-zGrey-3 text-[11px] font-black uppercase tracking-[0.2em]">
              Client <span className="text-white italic ml-1">{project.client?.name ?? "Unknown"}</span>
            </p>
            <span className="h-0.5 w-4 bg-zGrey-2" />
            <p className="text-zGrey-3 text-[11px] font-black uppercase tracking-[0.2em]">
              PID <span className="text-white font-mono ml-1">{project.id.slice(-6)}</span>
            </p>
          </div>
        </div>

        <div className="bg-zGrey-1 px-8 py-5 rounded-2xl border border-zGrey-2 shadow-2xl text-center min-w-[140px]">
          <span className="text-[9px] text-zGrey-3 font-black uppercase block tracking-[0.2em] mb-2">Op Status</span>
          <span className={`text-[11px] font-black uppercase tracking-widest px-3 py-1.5 rounded border ${projectStatusStyles[project.status]}`}>
            {project.status.replace('_', ' ')}
          </span>
        </div>
      </header>


      {/* ========================================= */}
      {/* --- PROJECT OVERVIEW MASTER PANEL --- */}
      {/* ========================================= */}
      <div className="bg-zGrey-1/50 border border-zGrey-2 p-6 md:p-7 rounded-3xl shadow-xl mb-10">

        {/* Panel Header */}
        <div className="mb-6 flex items-center gap-3">
          <h2 className="text-[10px] text-zGrey-3 font-black uppercase tracking-[0.2em]">Project Overview</h2>
        </div>

        {/* --- STATS ROW --- */}
        <div className="flex flex-col md:flex-row bg-zBlack/30 border border-zGrey-2 rounded-xl mb-6 divide-y md:divide-y-0 md:divide-x divide-zGrey-2/50 overflow-hidden">
  
  {/* Lead / Manager */}
  <div className="flex-1 py-3 px-5 hover:bg-zGrey-1/40 transition-colors flex flex-col justify-center">
    <span className="text-[10px] text-zGrey-3 font-semibold uppercase tracking-wider mb-0.5">Lead / Manager</span>
    <span className="text-sm font-bold text-white truncate">{project.manager?.name ?? "N/A"}</span>
  </div>

  {/* Priority */}
  <div className="flex-1 py-3 px-5 hover:bg-zGrey-1/40 transition-colors flex flex-col justify-center">
    <span className="text-[10px] text-zGrey-3 font-semibold uppercase tracking-wider mb-0.5">Priority</span>
    <span className={`text-sm font-bold tracking-wide ${priorityColors[project.priority]}`}>
      {project.priority}
    </span>
  </div>

  {/* Timeline */}
  <div className="flex-1 py-3 px-5 hover:bg-zGrey-1/40 transition-colors flex flex-col justify-center">
    <span className="text-[10px] text-zGrey-3 font-semibold uppercase tracking-wider mb-0.5">Timeline</span>
    <div className="flex items-center gap-1.5 text-sm font-bold text-white">
      <span>{project.startDate ? new Date(project.startDate).toLocaleDateString("en-GB") : "--"}</span>
      <span className="text-zGrey-3 font-normal text-xs">→</span>
      <span>{project.endDate ? new Date(project.endDate).toLocaleDateString("en-GB") : "TBD"}</span>
    </div>
  </div>

  {/* Progress */}
  <div className="flex-1 py-3 px-5 hover:bg-zGrey-1/40 transition-colors flex flex-col justify-center">
    <div className="flex justify-between items-end mb-1.5">
      <span className="text-[10px] text-zGrey-3 font-semibold uppercase tracking-wider">Progress</span>
      <span className="text-xs font-bold text-white">{project.progress ?? 0}%</span>
    </div>
    <div className="w-full bg-zGrey-1 border border-zGrey-2/50 rounded-full h-1.5 overflow-hidden">
      <div
        className="bg-primaryRed h-full transition-all duration-1000 ease-out"
        style={{ width: `${project.progress ?? 0}%` }}
      />
    </div>
  </div>
  
</div>

        {/* --- DESCRIPTION BLOCK --- */}
        <div className="bg-zBlack/40 border border-zGrey-2 p-6 rounded-2xl">
          <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest block mb-3 font-mono">Objective Brief</span>
          <p className="text-sm text-gray-300 leading-relaxed font-medium">
            {project.description || <span className="italic opacity-50">No objective brief provided.</span>}
          </p>

          {project.statusReason && (
            <div className="mt-4 p-4 bg-zGrey-1/50 border-l-2 border-primaryRed rounded-r-lg">
              <span className="text-[9px] text-primaryRed font-black uppercase tracking-[0.2em] block mb-1">Status Remarks</span>
              <p className="text-xs text-zGrey-3 italic font-medium">&quot;{project.statusReason}&quot;</p>
            </div>
          )}
        </div>

      </div>
      {/* --- TIMELINE (GANTT) --- */}
      <div className="mt-8 mb-10">
        <ProjectGanttChart
          tasks={displayedTasks}
          projectStartDate={project.startDate}
          projectEndDate={project.endDate}
        />
      </div>

      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      {/* --- TASK LIST HEADER --- */}
      <div className="flex justify-between items-end mb-6 mt-12 border-b border-zGrey-2 pb-4">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-wide text-white">
            {userRole === UserRole.EMPLOYEE ? `My Assignments` : `Mission Tasks`}
          </h2>
          <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest mt-1">
            Total Logs: <span className="text-primaryRed">{displayedTasks.length}</span>
          </p>
        </div>

        {/* ✅ DISABLE NEW TASK BUTTON IF ARCHIVED */}
        {canManageTasks && (
          <div className="flex items-center gap-3">
            <Link
              href={`/dashboard/projects/${project.id}/new`}
              className="bg-zBlack border border-zGrey-2 text-[10px] font-black uppercase tracking-widest text-white py-3 px-5 rounded-xl hover:border-primaryRed hover:text-primaryRed transition-all flex items-center gap-2"
            >
              <BasilAdd className="h-4 w-4" /> Initialize Task
            </Link>

            <Link
              href={`/dashboard/projects/${project.id}/new?mode=bulk`}
              className="bg-zBlack border border-zGrey-2 text-[10px] font-black uppercase tracking-widest text-white py-3 px-5 rounded-xl hover:border-primaryRed hover:text-primaryRed transition-all"
            >
              Bulk Initialize
            </Link>
          </div>
        )}
      </div>

      {/* --- TASK TABLE --- */}
      <div className="bg-zGrey-1 border border-zGrey-2 shadow-2xl overflow-hidden rounded-2xl">
        {displayedTasks.length === 0 ? (
          <p className="p-10 text-center text-zGrey-3 text-xs font-black uppercase tracking-widest" style={{ wordSpacing: "0.3em" }}>
            {userRole === UserRole.EMPLOYEE
              ? "No active assignments detected."
              : "No tasks initialized for this project."}
          </p>
        ) : (
          <table className="min-w-full divide-y divide-zGrey-2">
            <thead className="bg-zGrey-2/50 text-[10px] text-zGrey-3 uppercase font-black tracking-widest">
              <tr>
                <th className="px-6 py-4 text-left">Task Designation</th>
                <th className="px-6 py-4 text-left">Operators</th>
                <th className="px-6 py-4 text-left">Condition</th>
                <th className="px-6 py-4 text-left">Author</th>
                <th className="px-6 py-4 text-left">Last Sync</th>
                <th className="px-6 py-4 text-center">Execute</th>
              </tr>
            </thead>

            <tbody className="bg-zGrey-1 divide-y divide-zGrey-2/50">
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
                  // ✅ DISABLE TASK ACTIONS IF ARCHIVED
                  isManagerOrAdmin={isManagerOrAdmin && !project.isArchived}
                  taskStatusStyles={taskStatusStyles}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}