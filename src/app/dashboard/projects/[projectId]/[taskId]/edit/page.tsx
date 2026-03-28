// src/app/dashboard/projects/[projectId]/[taskId]/edit/page.tsx

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import Link from "next/link";
import EditTaskForm from "../components/EditTaskForm";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";

interface EditTaskPageProps {
  params: Promise<{
    projectId: string;
    taskId: string;
  }>;
}

export default async function EditTaskPage({ params }: EditTaskPageProps) {
  const { projectId, taskId } = await params;

  const session = await auth();
  const userRole = (session?.user as any)?.role as UserRole;

  if (!session?.user || (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER)) {
    redirect(`/dashboard/projects/${projectId}`);
  }

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      statusReason: true,
      startDate: true,
      endDate: true,
      projectId: true,
      members: {
        select: { userId: true },
      },
      project: {
        select: { name: true, managerId: true, endDate: true }, // ✅ ADDED endDate
      },
    },
  });

  if (!task || task.projectId !== projectId) {
    return (
      <div className="p-8 bg-zBlack min-h-screen text-primaryRed flex flex-col items-center">
        <h1 className="text-3xl font-black uppercase tracking-widest">Error: Task Not Found</h1>
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="text-zGrey-3 hover:text-white transition-colors mt-4 block text-[10px] font-black uppercase tracking-widest"
        >
          ← Back to Tasks
        </Link>
      </div>
    );
  }

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { role: UserRole.EMPLOYEE },
        { id: task.project.managerId },
      ],
    },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  });

  const assignedUserIds = task.members.map((m) => m.userId);

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <header className="mb-10 flex flex-col items-start gap-2">
          <Link
            href={`/dashboard/projects/${projectId}`}
            className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-[10px] font-black uppercase tracking-widest mb-6 group w-fit"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Mission Parameters
          </Link>

          <h1 className="text-4xl md:text-5xl font-black uppercase text-white leading-[0.9] tracking-tight">
            Reconfigure <span className="text-primaryRed">Task</span>
          </h1>
          
          <div className="flex items-center gap-3 mt-4">
            <span className="h-[2px] w-8 bg-primaryRed" />
            <p className="text-zGrey-3 text-[11px] font-black uppercase tracking-[0.2em]">
              Target Operation <span className="text-white italic ml-1">{task.project.name}</span>
            </p>
          </div>
        </header>

        <div className="bg-zGrey-1 w-full p-8 md:p-10 rounded-3xl border border-zGrey-2 shadow-2xl relative overflow-hidden">
          <EditTaskForm
            initialTask={{
              ...task,
              assignedUserIds,
            }}
            allUsers={users}
            projectId={projectId}
            projectEndDate={task.project.endDate} // ✅ PASSED TO FORM
          />
        </div>
      </div>
    </div>
  );
}