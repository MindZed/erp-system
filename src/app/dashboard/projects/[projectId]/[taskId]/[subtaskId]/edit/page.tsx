// src/app/dashboard/projects/[projectId]/[taskId]/[subtaskId]/edit/page.tsx

import prisma from "@/lib/prisma";
import SubtaskForm from "../../components/SubtaskForm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { TaskStatus, UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import AttachmentManager from "@/app/components/attachments/AttachmentManager";

export const metadata = {
  title: "Edit Subtask | MindZed ERP",
  description: "Edit an existing subtask.",
};

export default async function EditSubtaskPage({ params }: any) {
  const resolved = await Promise.resolve(params);
  const { projectId, taskId, subtaskId } = resolved;

  const session = await auth();
  if (!session?.user) redirect("/login");
  const currentUserId = session.user.id;
  const currentUserRole = (session.user as any).role as UserRole;

  const subtask = await prisma.subtask.findUnique({
    where: { id: subtaskId },
    select: {
      id: true,
      name: true,
      description: true,
      assignedToId: true,
      endDate: true,
      status: true,
      statusReason: true,
      createdById: true,
      assignedById: true,
      taskId: true,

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
      }
    },
  });

  if (!subtask) redirect(`/dashboard/projects/${projectId}`);

  // ⭐ Fetch parent task WITH MEMBERS and END DATE
  const parentTask = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      name: true,
      projectId: true,
      endDate: true, // ✅ FETCHED TASK DEADLINE
      members: {
        select: {
          user: {
            select: { id: true, name: true, role: true },
          },
        },
      },
    },
  });

  if (!parentTask || parentTask.projectId !== projectId) {
    redirect(`/dashboard/projects/${projectId}`);
  }

  const filteredAssignees = parentTask.members.map((m) => m.user);

  const initialSubtask = {
    id: subtask.id,
    name: subtask.name,
    description: subtask.description,
    assignedToId: subtask.assignedToId,
    endDate: subtask.endDate ? subtask.endDate.toISOString().split("T")[0] : null,
    status: subtask.status,
    statusReason: subtask.statusReason || null,
    createdById: subtask.createdById,
    assignedById: subtask.assignedById,
  };

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <header className="mb-10 flex flex-col items-start gap-2">
          <Link
            href={`/dashboard/projects/${projectId}/${taskId}`}
            className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-[10px] font-black uppercase tracking-widest mb-6 group w-fit"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Task Parameters
          </Link>

          <h1 className="text-4xl md:text-5xl font-black uppercase text-white leading-[0.9] tracking-tight">
            Reconfigure <span className="text-primaryRed">Subtask</span>
          </h1>
          
          <div className="flex items-center gap-3 mt-4">
            <span className="h-[2px] w-8 bg-primaryRed" />
            <p className="text-zGrey-3 text-[11px] font-black uppercase tracking-[0.2em]">
              Parent Designation <span className="text-white italic ml-1">{parentTask.name}</span>
            </p>
          </div>
        </header>

        <div className="bg-zGrey-1 w-full p-8 md:p-10 rounded-3xl border border-zGrey-2 shadow-2xl relative overflow-hidden">
          <SubtaskForm
            taskId={taskId}
            projectId={projectId}
            taskName={parentTask.name}
            assignees={filteredAssignees}
            currentUserId={currentUserId}
            currentUserRole={currentUserRole}
            initialSubtask={initialSubtask}
            taskEndDate={parentTask.endDate} 
          />
        </div>

        {/* ✅ EVIDENCE LAYER MODULE */}
        <div className="mt-12">
          <AttachmentManager 
            projectId={projectId}
            taskId={taskId}
            subtaskId={subtaskId}
            attachments={subtask.attachments}
            currentUserRole={currentUserRole} 
            currentUserId={currentUserId} 
          />
        </div>
      </div>
    </div>
  );
}