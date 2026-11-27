// src/app/dashboard/projects/[projectId]/[taskId]/page.tsx

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, TaskStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import Link from "next/link";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import SubtaskForm from "./components/SubtaskForm";
import MissionLog from "./components/MissionLog";
import KanbanBoard from "./components/KanbanBoard";
import AttachmentManager from "@/app/components/attachments/AttachmentManager";

const formatEnum = (value: string) =>
  value
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

const taskStatusMeta: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  PENDING: { bg: "bg-surface-panel", text: "text-text-muted", dot: "bg-text-muted", label: "Pending" },
  IN_PROGRESS: { bg: "bg-status-success/10", text: "text-status-success", dot: "bg-status-success", label: "In Progress" },
  COMPLETED: { bg: "bg-status-success/15", text: "text-status-success", dot: "bg-status-success", label: "Completed" },
  ON_HOLD: { bg: "bg-status-warning/10", text: "text-status-warning", dot: "bg-status-warning", label: "On Hold" },
  DELAYED: { bg: "bg-status-danger/10", text: "text-status-danger", dot: "bg-status-danger", label: "Delayed" },
  CANCELLED: { bg: "bg-surface-card", text: "text-text-muted", dot: "bg-text-muted", label: "Cancelled" },
};

export default async function TaskDetailPage({ params, searchParams }: any) {
  const resolvedParams = await Promise.resolve(params);
  const { projectId, taskId } = resolvedParams;

  const resolvedSearchParams = searchParams ? await Promise.resolve(searchParams) : {};
  const isBoardView = resolvedSearchParams?.view === "board";

  const session = await auth();
  if (!session?.user) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  const userId = session.user.id;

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
      comments: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          content: true,
          createdAt: true,
          authorId: true,
          isDeleted: true,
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

  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;
  const isMember = task.members.some((m) => m.user.id === userId);

  if (userRole === UserRole.EMPLOYEE && !isMember) {
    return (
      <div className="p-8 bg-background min-h-screen text-text-primary flex flex-col items-center justify-center">
        <h1 className="text-2xl font-display font-semibold mb-2">Access Restricted</h1>
        <p className="text-text-muted text-sm mb-6">You are not assigned to this deliverable.</p>
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-elevated border border-border-subtle text-text-primary text-xs font-medium hover:border-border-strong transition-all"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Return to Project</span>
        </Link>
      </div>
    );
  }

  const users = task.members.map((m) => m.user);
  const statusMeta = taskStatusMeta[task.status] || {
    bg: "bg-surface-panel",
    text: "text-text-secondary",
    dot: "bg-text-secondary",
    label: task.status,
  };

  const formatDate = (date?: Date | null) => {
    if (!date) return "---";
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="p-4 md:p-8 bg-background min-h-screen text-text-primary selection:bg-primary-container selection:text-text-primary">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* BREADCRUMBS & TOP BAR */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 font-data-mono text-xs text-text-muted">
            <Link href="/dashboard/projects" className="hover:text-text-secondary transition-colors">
              Projects
            </Link>
            <span className="text-border-strong">/</span>
            <Link
              href={`/dashboard/projects/${projectId}`}
              className="hover:text-text-secondary transition-colors truncate max-w-xs"
            >
              {task.project.name}
            </Link>
            <span className="text-border-strong">/</span>
            <span className="text-primary font-medium tracking-tight truncate max-w-md">
              {task.name}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div>
              <h1 className="font-display font-semibold text-[30px] text-text-primary tracking-tight leading-tight">
                {task.name}
              </h1>
              <div className="w-10 h-[3px] bg-primary-container rounded-full mt-2" />
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border border-border-subtle ${statusMeta.bg} ${statusMeta.text}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>

              {isManagerOrAdmin && (
                <>
                  <Link
                    href={`/dashboard/projects/${projectId}/${task.id}/edit`}
                    className="h-8 px-3 rounded-lg bg-surface-elevated hover:bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]">edit</span>
                    <span>Edit Task</span>
                  </Link>

                  <DeleteTargetButton
                    target="task"
                    targetId={task.id}
                    parentId={projectId}
                    targetName={task.name}
                    className="h-8 px-3 rounded-lg bg-surface-elevated hover:bg-status-danger/10 border border-border-subtle text-text-secondary hover:text-status-danger text-xs font-medium flex items-center gap-1.5 transition-colors"
                  />
                </>
              )}
            </div>
          </div>
        </div>

        {/* TASK DETAILS INFO CARD */}
        <div className="bg-surface-card border border-border-subtle p-5 rounded-xl shadow-sm space-y-4">
          <div>
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold block mb-1">
              Deliverable Scope &amp; Acceptance Criteria
            </span>
            <p className="text-sm text-text-secondary leading-relaxed">
              {task.description || <span className="italic text-text-muted">No description provided.</span>}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-border-subtle">
            <div>
              <span className="font-label-sm text-[10px] uppercase tracking-wider text-text-muted font-semibold block mb-1.5">
                Assigned Team Members
              </span>
              <div className="flex flex-wrap gap-1.5">
                {task.members.length > 0 ? (
                  task.members.map((m) => (
                    <span
                      key={m.user.id}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-panel border border-border-subtle text-text-primary text-xs font-medium"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-action-red" />
                      {m.user.name}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-text-muted italic">Unassigned</span>
                )}
              </div>
            </div>

            <div>
              <span className="font-label-sm text-[10px] uppercase tracking-wider text-text-muted font-semibold block mb-1">
                Author
              </span>
              <p className="text-xs text-text-primary font-medium">{task.createdBy?.name || "System"}</p>
            </div>

            <div>
              <span className="font-label-sm text-[10px] uppercase tracking-wider text-text-muted font-semibold block mb-1">
                Target Deadline
              </span>
              <p className="text-xs font-data-mono text-text-primary font-medium">
                {formatDate(task.endDate)}
              </p>
            </div>
          </div>
        </div>

        {/* SPLIT VIEW: SUBTASKS / ATTACHMENTS & DISCUSSION LOG */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* LEFT: SUBTASKS & ATTACHMENTS */}
          <div className="xl:col-span-2 space-y-6">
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

            {/* SUBTASKS CONTAINER */}
            <div className="bg-surface-panel rounded-xl border border-border-subtle shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 bg-[#0A0A0A] border-b border-border-subtle flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display font-semibold text-base text-text-primary">
                    Subtasks &amp; Checklist
                  </h2>
                  <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle text-text-muted font-data-mono text-xs">
                    {task.subtasks.length} items
                  </span>
                </div>

                <div className="inline-flex items-center p-0.5 bg-surface-card border border-border-subtle rounded-lg text-xs">
                  <Link
                    href={`/dashboard/projects/${projectId}/${taskId}?view=list`}
                    className={`px-3 py-1 rounded transition-colors ${
                      !isBoardView
                        ? "bg-surface-elevated text-text-primary font-semibold shadow-sm"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    List
                  </Link>
                  <Link
                    href={`/dashboard/projects/${projectId}/${taskId}?view=board`}
                    className={`px-3 py-1 rounded transition-colors ${
                      isBoardView
                        ? "bg-surface-elevated text-text-primary font-semibold shadow-sm"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    Board
                  </Link>
                </div>
              </div>

              {isBoardView ? (
                <div className="p-4">
                  <KanbanBoard
                    taskId={taskId}
                    projectId={projectId}
                    initialSubtasks={task.subtasks}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto w-full">
                  {task.subtasks.length === 0 ? (
                    <div className="p-12 text-center text-text-muted text-xs">
                      No subtasks added yet. Add smaller checklist items above to track progress.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse select-text">
                      <thead>
                        <tr className="h-9 bg-[#0A0A0A] text-text-muted font-label-sm text-[11px] uppercase tracking-wider border-b border-border-subtle">
                          <th className="px-4 py-2 font-semibold">Subtask Deliverable</th>
                          <th className="px-4 py-2 font-semibold">Assignee</th>
                          <th className="px-4 py-2 font-semibold">Status</th>
                          <th className="px-4 py-2 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-xs">
                        {task.subtasks.map((st: any) => (
                          <tr key={st.id} className="hover:bg-surface-card/60 transition-colors group h-12">
                            <td className="px-4 py-2.5">
                              <span className="font-medium text-text-primary">{st.name}</span>
                            </td>
                            <td className="px-4 py-2.5">
                              <span className="font-data-mono text-text-secondary">
                                {st.assignedTo?.name || "Unassigned"}
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-surface-card border border-border-subtle text-text-secondary">
                                {formatEnum(st.status)}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                                <Link
                                  href={`/dashboard/projects/${projectId}/${taskId}/${st.id}/edit`}
                                  className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                                  title="Edit subtask"
                                >
                                  <span className="material-symbols-outlined text-[16px]">edit</span>
                                </Link>

                                <DeleteTargetButton
                                  target="subtask"
                                  targetId={st.id}
                                  parentId={taskId}
                                  className="p-1 rounded text-text-muted hover:text-status-danger hover:bg-surface-elevated transition-colors"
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
            </div>

            {/* ATTACHMENT MANAGER */}
            <div className="bg-surface-card border border-border-subtle rounded-xl p-5 shadow-sm">
              <AttachmentManager
                projectId={projectId}
                taskId={taskId}
                attachments={task.attachments}
                currentUserRole={userRole}
                currentUserId={userId}
              />
            </div>
          </div>

          {/* RIGHT: TASK DISCUSSION & ACTIVITY LOG */}
          <div className="xl:col-span-1">
            <div className="sticky top-20">
              <MissionLog
                taskId={taskId}
                projectId={projectId}
                currentUserId={userId}
                currentUserRole={userRole}
                comments={task.comments}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
