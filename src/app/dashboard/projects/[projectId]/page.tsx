// src/app/dashboard/projects/[projectId]/page.tsx

import prisma from "@/lib/prisma";
import Link from "next/link";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import ProjectNotificationBar from "../components/ProjectNotificationBar";
import { AkarIconsEdit, BasilAdd } from "@/app/components/Svgs/svgs";
import { TaskStatus, UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import React from "react";
import TaskRowClient from "./components/TaskRowClient";

type Props = {
<<<<<<< HEAD
  params: { projectId: string };
  searchParams?: { [key: string]: string | undefined };
};

export default async function ProjectDetailPage({ params, searchParams }: Props) {
  const { projectId } = params;
  const { status, name, message, action } = searchParams || {};
=======
  params?: Promise<{ projectId?: string }>;
  searchParams?: Promise<{ [key: string]: string | undefined }>;
};

export default async function ProjectDetailPage({ params, searchParams }: Props) {
  const resolvedParams = params ? await params : {};
  const projectId = resolvedParams.projectId;

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const { status, name, message, action } = resolvedSearchParams;
>>>>>>> 45f78a1b2c60c9750f52ad8ec43f402e4ee2ccb5

  if (!projectId || typeof projectId !== "string") redirect("/dashboard/projects");

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const userRole = (session.user as any).role as UserRole;

  // RBAC GROUPS
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  const formatEnum = (value: string) =>
    value
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

  const projectStatusStyles: Record<string, string> = {
    PENDING: "bg-gray-400 text-gray-700",
    ACTIVE: "bg-blue-400 text-blue-900",
    COMPLETED: "bg-green-400 text-green-900",
    ON_HOLD: "bg-amber-500 text-orange-800",
    DELAYED: "bg-yellow-600 text-yellow-900",
    CANCELLED: "bg-red-400 text-red-900",
  };

  const taskStatusStyles: Record<string, string> = {
    PENDING: "bg-gray-400 text-gray-700",
    IN_PROGRESS: "bg-blue-400 text-blue-900",
    COMPLETED: "bg-green-400 text-green-900",
    ON_HOLD: "bg-amber-500 text-orange-800",
  };

  const priorityColors: Record<string, string> = {
    LOW: "text-green-500",
    MEDIUM: "text-blue-400",
    HIGH: "text-orange-500",
    URGENT: "text-red-500 font-bold",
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
<<<<<<< HEAD

=======
>>>>>>> 45f78a1b2c60c9750f52ad8ec43f402e4ee2ccb5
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
      <div className="p-8 text-red-600">
        <h1 className="text-3xl font-bold mb-4">Error: Project Not Found</h1>
        <Link href="/dashboard/projects">← Back to Project List</Link>
      </div>
    );
  }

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
<<<<<<< HEAD
      <Link href="/dashboard/projects" className="text-primaryRed hover:underline text-sm mb-4 block">
        ← Back to Projects List
=======

      {/* ✅ DYNAMIC BACK BUTTON */}
      <Link
        href={project.isArchived ? "/dashboard/projects/archive" : "/dashboard/projects"}
        className="text-primaryRed hover:underline text-sm mb-4 block"
      >
        ← {project.isArchived ? "Back to Archives" : "Back to Projects List"}
>>>>>>> 45f78a1b2c60c9750f52ad8ec43f402e4ee2ccb5
      </Link>

      {/* ✅ ARCHIVE WARNING BANNER */}
      {project.isArchived && (
        <div className="mb-6 bg-red-900/20 border border-red-500/50 p-6 rounded-xl flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-4">
            <span className="text-3xl">⚠️</span>
            <div>
              <h2 className="text-red-500 font-black uppercase tracking-wider text-lg">This Project is Archived</h2>
              <p className="text-gray-300 text-sm mt-1">
                Archived on <span className="text-white font-bold">{new Date(project.deletedAt).toLocaleDateString("en-GB")}</span>
                {project.deleteReason && <> — Reason: <span className="italic text-white">
                  &quot;{project.deleteReason}&quot;
                </span>
                </>}
              </p>
            </div>
          </div>
          <div className="px-4 py-2 bg-red-600/20 border border-red-600 text-red-500 text-[10px] font-black rounded uppercase tracking-widest">
            Read Only Mode
          </div>
        </div>
      )}

      {/* PROJECT HEADER */}
<<<<<<< HEAD
      {/* unchanged content here... */}

      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      {/* rest of the JSX unchanged */}
=======
      <div className={`mb-6 bg-zGrey-1 p-6 rounded-lg shadow ${project.isArchived ? 'border-l-4 border-red-500' : ''}`}>
        <div className="flex justify-between items-start">
          <h1 className="text-3xl font-bold uppercase text-white">{project.name}</h1>
          <span
            className={`px-3 py-1 inline-flex text-sm leading-5 font-bold rounded-full ${projectStatusStyles[project.status]
              }`}
          >
            {formatEnum(project.status)}
          </span>
        </div>

        {/* INFO GRID */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm text-zGrey-3 border-b border-zGrey-2 pb-4">
          <p><strong>Project ID:</strong> {project.id}</p>
          <p><strong>Manager:</strong> {project.manager?.name ?? "N/A"}</p>
          <p><strong>Client:</strong> {project.client?.name ?? "N/A"}</p>
          <p>
            <strong>Priority:</strong>
            <span className={`ml-1 ${priorityColors[project.priority]}`}>
              {formatEnum(project.priority)}
            </span>
          </p>
          <p><strong>Created By:</strong> {project.createdBy?.name}</p>
          <p><strong>Start Date:</strong> {project.startDate ? new Date(project.startDate).toLocaleDateString() : "N/A"}</p>
          <p><strong>End Date:</strong> {project.endDate ? new Date(project.endDate).toLocaleDateString() : "N/A"}</p>

          <div className="col-span-2 md:col-span-1">
            <strong>Progress:</strong>
            <div className="w-full bg-gray-700 rounded-full h-2.5 mt-1">
              <div
                className="bg-active h-2.5 rounded-full"
                style={{ width: `${project.progress ?? 0}%` }}
              ></div>
            </div>
            <span className="text-xs">{project.progress ?? 0}% Complete</span>
          </div>
        </div>

        {/* DESCRIPTION */}
        <p className="mt-4 text-zGrey-3 text-sm">
          <strong>Description:</strong> {project.description || "No description provided."}
        </p>

        {project.statusReason && (
          <p className="mt-2 p-2 bg-gray-800 rounded text-xs text-zGrey-3">
            <strong>Status Reason (Manager):</strong> {project.statusReason}
          </p>
        )}
      </div>

      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      {/* TASK LIST HEADER */}
      <div className="flex justify-between items-center mb-6 mt-10">
        <h2 className="text-2xl font-bold">
          {userRole === UserRole.EMPLOYEE ? `My Assigned Tasks` : `Tasks`} ({displayedTasks.length})
        </h2>

        {/* ✅ DISABLE NEW TASK BUTTON IF ARCHIVED */}
        {isManagerOrAdmin && !project.isArchived && (
          <Link
            href={`/dashboard/projects/${project.id}/new`}
            className="bg-primaryRed text-xs text-white py-3 px-4 rounded-2xl hover:bg-primaryRed/80 flex items-center gap-2"
          >
            <BasilAdd className="h-7" /> New Task
          </Link>
        )}
      </div>

      {/* TASK TABLE */}
      <div className="bg-zGrey-1 shadow overflow-hidden sm:rounded-lg">
        {displayedTasks.length === 0 ? (
          <p className="p-4 text-center text-white">
            {userRole === UserRole.EMPLOYEE
              ? "You have no tasks assigned to you in this project."
              : "No tasks found for this project."}
          </p>
        ) : (
          <table className="min-w-full divide-y divide-zGrey-2">
            <thead className="bg-zGrey-2 text-white uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-3 text-left">Task Name</th>
                <th className="px-6 py-3 text-left">Assigned To</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-left">Created By</th>
                <th className="px-6 py-3 text-left">Updated At</th>
                <th className="px-6 py-3 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="bg-zGrey-1 divide-y divide-zGrey-2">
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
>>>>>>> 45f78a1b2c60c9750f52ad8ec43f402e4ee2ccb5
    </div>
  );
}