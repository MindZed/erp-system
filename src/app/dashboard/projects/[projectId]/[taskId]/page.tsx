// src/app/dashboard/projects/[projectId]/[taskId]/page.tsx

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, TaskStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import Link from "next/link";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import SubtaskForm from "./components/SubtaskForm";
import { AkarIconsEdit, MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import MissionLog from "./components/MissionLog";
import KanbanBoard from "./components/KanbanBoard";
import AttachmentManager from "@/app/components/attachments/AttachmentManager";

const formatEnum = (value: string) =>
  value
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

const taskStatusStyles: Record<string, string> = {
  PENDING: "border-white/10 text-white/40 bg-black/40",
  IN_PROGRESS: "border-blue-500/30 text-blue-400 bg-blue-500/10 shadow-[0_0_10px_rgba(59,130,246,0.1)]",
  COMPLETED: "border-emerald-500/30 text-emerald-400 bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.1)]",
  ON_HOLD: "border-amber-500/30 text-amber-400 bg-amber-500/10 shadow-[0_0_10px_rgba(245,158,11,0.1)]",
};

// ✅ ADDED searchParams TO PROPS
export default async function TaskDetailPage({ params, searchParams }: any) {
  const resolvedParams = await Promise.resolve(params);
  const { projectId, taskId } = resolvedParams;

  // ✅ EXTRACT VIEW MODE FROM URL
  const resolvedSearchParams = searchParams ? await Promise.resolve(searchParams) : {};
  const isBoardView = resolvedSearchParams?.view === "board";

  const session = await auth();
  if (!session?.user) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  const userId = session.user.id;

  // ⭐ FETCH TASK (multi-members included)
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      startDate: true,
      endDate: true,
      projectId: true,
      project: { select: { id: true, name: true } },

      members: {
        select: {
          user: { select: { id: true, name: true, role: true } },
        },
      },

      createdBy: { select: { id: true, name: true } },

      // ✅ FETCH COMMENTS WITH SOFT DELETE FLAG
      comments: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          content: true,
          createdAt: true,
          authorId: true,
          isDeleted: true, // MUST SELECT THIS FOR THE UI TO KNOW
          author: { select: { name: true, role: true } },
        },
      },

      subtasks: {
        where: { isArchived: false },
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
          assignedBy: { select: { name: true } },
        },
      },

      // ✅ FETCH EVIDENCE & RESOURCES
      attachments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          url: true,
          type: true,
          uploadedById: true,
          createdAt: true,
          uploadedBy: { select: { name: true } },
        },
      },
    },
  });

  if (!task) redirect(`/dashboard/projects/${projectId}`);

  // ⭐ RBAC RULES
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;
  const isMember = task.members.some((m) => m.user.id === userId);

  // Employee can only open tasks assigned to them
  if (userRole === UserRole.EMPLOYEE && !isMember) {
    return (
      <div className="p-4 md:p-8 bg-transparent min-h-screen text-red-500 flex flex-col items-center justify-center selection:bg-red-500/30">
        <h1 className="text-3xl font-black uppercase tracking-widest mb-4 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Access Denied</h1>
        <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-6">You are not assigned to this operation.</p>
        <Link href={`/dashboard/projects/${projectId}`} className="text-white/40 hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest flex items-center gap-2 group">
          <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" /> Return to Mission Parameters
        </Link>
      </div>
    );
  }

  // ⭐ Valid assignees = ONLY users assigned to this task
  const users = task.members.map((m) => m.user);

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen text-white selection:bg-red-500/30">

      {/* --- HEADER --- */}
      <header className="mb-10 flex flex-col items-start gap-2">
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest mb-6 group w-fit"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
          Back to {task.project.name}
        </Link>

        <div className="flex flex-col md:flex-row justify-between w-full items-start md:items-end gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              {task.name}
            </h1>
            <div className="flex items-center gap-3 mt-4">
              <span className="h-[2px] w-8 bg-red-500/50" />
              <p className="text-white/40 text-[11px] font-black uppercase tracking-[0.2em]">
                Task Identity <span className="text-white font-mono ml-1">{task.id.slice(-6)}</span>
              </p>
            </div>
          </div>

          <div className="bg-[#131313]/80 backdrop-blur-xl px-8 py-5 rounded-[2rem] border border-white/5 shadow-2xl text-center min-w-[140px]">
            <span className="text-[9px] text-white/40 font-black uppercase block tracking-[0.2em] mb-2">Op Status</span>
            <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded border ${taskStatusStyles[task.status]}`}>
              {formatEnum(task.status)}
            </span>
          </div>
        </div>
      </header>

      {/* --- TASK DETAILS INFO GRID --- */}
      <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-8 rounded-[2.5rem] shadow-2xl mb-10 transition-all hover:border-white/10">
        <span className="text-[10px] text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)] font-black uppercase tracking-widest block mb-3 font-mono">Objective Brief</span>
        <p className="text-sm text-white/80 leading-relaxed font-medium pb-6 border-b border-white/10">
          {task.description || <span className="italic opacity-50">No description provided.</span>}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          <div>
            <span className="text-[10px] text-white/40 font-black uppercase tracking-widest block mb-2 font-mono">Operators</span>
            <div className="flex flex-wrap gap-2">
              {task.members.length > 0 ? task.members.map((m) => (
                <span key={m.user.id} className="text-[10px] bg-black/40 border border-white/10 text-white/60 font-black uppercase tracking-widest px-3 py-1.5 rounded-xl shadow-[0_0_10px_rgba(0,0,0,0.2)]">
                  {m.user.name}
                </span>
              )) : <span className="text-[10px] text-white/40 italic font-bold uppercase tracking-widest">Unassigned</span>}
            </div>
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-black uppercase tracking-widest block mb-2 font-mono">Author</span>
            <p className="text-sm font-black text-white uppercase tracking-wider">{task.createdBy?.name || "System"}</p>
          </div>
          <div>
            <span className="text-[10px] text-white/40 font-black uppercase tracking-widest block mb-2 font-mono">Deadline</span>
            <p className="text-sm font-black text-white uppercase tracking-wider">{task.endDate ? new Date(task.endDate).toLocaleDateString("en-GB") : "TBD"}</p>
          </div>
        </div>
      </div>

      {/* --- SPLIT VIEW: SUBTASKS & MISSION LOG --- */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

        {/* --- LEFT SIDE: SUBTASKS --- */}
        <div className="xl:col-span-2 space-y-8">

          {/* Subtask Form */}
          {(userRole === UserRole.MANAGER || userRole === UserRole.EMPLOYEE) && (
            <SubtaskForm
              taskId={taskId}
              projectId={projectId}
              taskName={task.name}
              assignees={users}
              currentUserId={userId}
              currentUserRole={userRole}
              taskStartDate={task.startDate}
              taskEndDate={task.endDate}
              startCollapsed={true}
            />
          )}

          {/* --- SUBTASKS SECTION --- */}
          <div>
            <div className="flex justify-between items-end mb-6 border-b border-white/10 pb-6 mt-12">
              <div>
                <h2 className="text-2xl font-black uppercase tracking-tight text-white">
                  Sub-Operations
                </h2>
                <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mt-1">
                  Total Nodes: <span className="text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">{task.subtasks.length}</span>
                </p>
              </div>

              {/* ✅ NEW: VIEW MODE TOGGLE */}
              <div className="flex items-center bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-1 shadow-[0_0_15px_rgba(0,0,0,0.3)]">
                <Link
                  href={`/dashboard/projects/${projectId}/${taskId}?view=list`}
                  className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${!isBoardView
                    ? "bg-[#131313]/80 text-white shadow-md border border-white/10"
                    : "text-white/40 hover:text-white"
                    }`}
                >
                  List
                </Link>
                <Link
                  href={`/dashboard/projects/${projectId}/${taskId}?view=board`}
                  className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${isBoardView
                    ? "bg-[#131313]/80 text-white shadow-md border border-white/10"
                    : "text-white/40 hover:text-white"
                    }`}
                >
                  Board
                </Link>
              </div>
            </div>

            {/* ✅ CONDITIONAL RENDER: BOARD OR TABLE */}
            {isBoardView ? (
              <KanbanBoard
                taskId={taskId}
                projectId={projectId}
                initialSubtasks={task.subtasks}
              />
            ) : (
              <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 shadow-2xl overflow-hidden rounded-[2rem]">
                {task.subtasks.length === 0 ? (
                  <p className="p-12 text-center text-white/40 text-[10px] font-black uppercase tracking-widest italic" style={{ wordSpacing: "0.3em" }}>
                    No sub-operations detected.
                  </p>
                ) : (
                  <table className="min-w-full divide-y divide-white/5">
                    <thead className="bg-black/40 text-[9px] text-white/40 uppercase font-black tracking-widest border-b border-white/10">
                      <tr>
                        <th className="px-6 py-5 text-left">Node Designation</th>
                        <th className="px-6 py-5 text-left">Operator</th>
                        <th className="px-6 py-5 text-left">Condition</th>
                        <th className="px-6 py-5 text-center">Execute</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {task.subtasks.map((st: any) => (
                        <tr key={st.id} className="hover:bg-white/5 transition-all group">
                          <td className="px-6 py-4">
                            <span className="text-[11px] font-black uppercase tracking-wide text-white block">
                              {st.name}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span className="text-[9px] bg-black/40 border border-white/10 text-white/60 font-black uppercase tracking-widest px-2 py-1 rounded">
                              {st.assignedTo?.name || "Unassigned"}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 text-[8px] font-black rounded border uppercase tracking-widest ${taskStatusStyles[st.status]}`}>
                              {formatEnum(st.status)}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-center">
                            <div className="flex justify-center items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                              <Link
                                href={`/dashboard/projects/${projectId}/${taskId}/${st.id}/edit`}
                                className="flex items-center justify-center p-2 bg-black/40 border border-white/10 text-white/60 rounded hover:text-white hover:border-white/30 transition-all"
                              >
                                <AkarIconsEdit className="h-4 w-4" />
                              </Link>

                              <div className="scale-110 ml-1">
                                <DeleteTargetButton
                                  target="subtask"
                                  targetId={st.id}
                                  parentId={taskId}
                                  className="flex items-center justify-center p-2 bg-black/40 border border-white/10 text-white/60 rounded hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/20 transition-all"
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* ✅ EVIDENCE & RESOURCES MODULE */}
            <div className="mt-12">
              <AttachmentManager
                projectId={projectId}
                taskId={taskId}
                attachments={task.attachments}
                currentUserRole={userRole}
                currentUserId={userId}
              />
            </div>

          </div>
        </div>

        {/* --- RIGHT SIDE: MISSION LOG --- */}
        <div className="xl:col-span-1">
          <div className="sticky top-8">
            <MissionLog
              taskId={taskId}
              projectId={projectId}
              currentUserId={userId}
              currentUserRole={userRole} // ✅ PASSED ROLE TO MISSION LOG
              comments={task.comments}
            />
          </div>
        </div>

      </div>

    </div>
  );
}