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
  PENDING: "border-gray-500 text-gray-400 bg-gray-500/10",
  IN_PROGRESS: "border-blue-500 text-blue-400 bg-blue-500/10",
  COMPLETED: "border-green-500 text-green-400 bg-green-500/10",
  ON_HOLD: "border-orange-500 text-orange-400 bg-orange-500/10",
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
      <div className="p-8 bg-zBlack min-h-screen text-primaryRed flex flex-col items-center justify-center">
        <h1 className="text-3xl font-black uppercase tracking-widest mb-4">Access Denied</h1>
        <p className="text-xs font-bold text-zGrey-3 uppercase tracking-widest mb-6">You are not assigned to this operation.</p>
        <Link href={`/dashboard/projects/${projectId}`} className="text-zGrey-3 hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest">
          ← Return to Mission Parameters
        </Link>
      </div>
    );
  }

  // ⭐ Valid assignees = ONLY users assigned to this task
  const users = task.members.map((m) => m.user);

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white">

      {/* --- HEADER --- */}
      <header className="mb-10 flex flex-col items-start gap-2">
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-[10px] font-black uppercase tracking-widest mb-6 group w-fit"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
          Back to {task.project.name}
        </Link>

        <div className="flex flex-col md:flex-row justify-between w-full items-start md:items-end gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-black uppercase text-white leading-[0.9] tracking-tight">
              {task.name}
            </h1>
            <div className="flex items-center gap-3 mt-4">
              <span className="h-[2px] w-8 bg-primaryRed" />
              <p className="text-zGrey-3 text-[11px] font-black uppercase tracking-[0.2em]">
                Task Identity <span className="text-white font-mono ml-1">{task.id.slice(-6)}</span>
              </p>
            </div>
          </div>

          <div className="bg-zGrey-1 px-8 py-4 rounded-2xl border border-zGrey-2 shadow-2xl text-center min-w-[140px]">
            <span className="text-[9px] text-zGrey-3 font-black uppercase block tracking-[0.2em] mb-2">Op Status</span>
            <span className={`text-[11px] font-black uppercase tracking-widest px-3 py-1.5 rounded border ${taskStatusStyles[task.status]}`}>
              {formatEnum(task.status)}
            </span>
          </div>
        </div>
      </header>

      {/* --- TASK DETAILS INFO GRID --- */}
      <div className="bg-zGrey-1 border border-zGrey-2 p-8 rounded-3xl shadow-2xl mb-10">
        <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest block mb-3 font-mono">Objective Brief</span>
        <p className="text-sm text-gray-300 leading-relaxed font-medium pb-6 border-b border-zGrey-2">
          {task.description || <span className="italic opacity-50">No description provided.</span>}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          <div>
            <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest block mb-2 font-mono">Operators</span>
            <div className="flex flex-wrap gap-2">
              {task.members.length > 0 ? task.members.map((m) => (
                <span key={m.user.id} className="text-[10px] bg-zBlack border border-zGrey-2 text-white font-black uppercase tracking-widest px-2 py-1 rounded">
                  {m.user.name}
                </span>
              )) : <span className="text-[10px] text-zGrey-3 italic font-bold uppercase tracking-widest">Unassigned</span>}
            </div>
          </div>
          <div>
            <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest block mb-2 font-mono">Author</span>
            <p className="text-sm font-black text-white uppercase tracking-wider">{task.createdBy?.name || "System"}</p>
          </div>
          <div>
            <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest block mb-2 font-mono">Deadline</span>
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
            <div className="flex justify-between items-end mb-6 border-b border-zGrey-2 pb-4 mt-8">
              <div>
                <h2 className="text-xl font-black uppercase tracking-wide text-white">
                  Sub-Operations
                </h2>
                <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest mt-1">
                  Total Nodes: <span className="text-primaryRed">{task.subtasks.length}</span>
                </p>
              </div>

              {/* ✅ NEW: VIEW MODE TOGGLE */}
              <div className="flex items-center bg-zBlack border border-zGrey-2 rounded-lg p-1">
                <Link
                  href={`/dashboard/projects/${projectId}/${taskId}?view=list`}
                  className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-md transition-all ${!isBoardView
                    ? "bg-zGrey-1 text-white shadow-md border border-zGrey-2"
                    : "text-zGrey-3 hover:text-white"
                    }`}
                >
                  List
                </Link>
                <Link
                  href={`/dashboard/projects/${projectId}/${taskId}?view=board`}
                  className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-md transition-all ${isBoardView
                    ? "bg-zGrey-1 text-white shadow-md border border-zGrey-2"
                    : "text-zGrey-3 hover:text-white"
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
              <div className="bg-zGrey-1 border border-zGrey-2 shadow-2xl overflow-hidden rounded-2xl">
                {task.subtasks.length === 0 ? (
                  <p className="p-10 text-center text-zGrey-3 text-xs font-black uppercase tracking-widest" style={{ wordSpacing: "0.3em" }}>
                    No sub-operations detected.
                  </p>
                ) : (
                  <table className="min-w-full divide-y divide-zGrey-2">
                    <thead className="bg-zGrey-2/50 text-[9px] text-zGrey-3 uppercase font-black tracking-widest">
                      <tr>
                        <th className="px-6 py-4 text-left">Node Designation</th>
                        <th className="px-6 py-4 text-left">Operator</th>
                        <th className="px-6 py-4 text-left">Condition</th>
                        <th className="px-6 py-4 text-center">Execute</th>
                      </tr>
                    </thead>
                    <tbody className="bg-zBlack/40 divide-y divide-zGrey-2/50">
                      {task.subtasks.map((st: any) => (
                        <tr key={st.id} className="hover:bg-zGrey-2/20 transition-all">
                          <td className="px-6 py-4">
                            <span className="text-[11px] font-black uppercase tracking-wide text-white block">
                              {st.name}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span className="text-[9px] bg-zGrey-1 border border-zGrey-2 text-zGrey-3 font-black uppercase tracking-widest px-2 py-1 rounded">
                              {st.assignedTo?.name || "Unassigned"}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 text-[8px] font-black rounded border uppercase tracking-widest ${taskStatusStyles[st.status]}`}>
                              {formatEnum(st.status)}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-center">
                            <div className="flex justify-center items-center gap-2">
                              <Link
                                href={`/dashboard/projects/${projectId}/${taskId}/${st.id}/edit`}
                                className="flex items-center justify-center p-2 bg-zBlack border border-zGrey-2 text-zGrey-3 rounded hover:text-primaryRed hover:border-primaryRed transition-all"
                              >
                                <AkarIconsEdit className="h-4 w-4" />
                              </Link>

                              <DeleteTargetButton
                                target="subtask"
                                targetId={st.id}
                                parentId={taskId}
                                className="flex items-center justify-center p-2 bg-zBlack border border-zGrey-2 text-zGrey-3 rounded hover:text-primaryRed hover:border-primaryRed transition-all"
                              />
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