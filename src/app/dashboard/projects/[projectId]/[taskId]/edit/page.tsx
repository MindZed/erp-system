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
      <div className="p-4 md:p-8 bg-transparent min-h-screen text-red-500 flex flex-col items-center justify-center selection:bg-red-500/30">
        <h1 className="text-3xl font-black uppercase tracking-widest drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Error: Task Not Found</h1>
        <Link
          href={`/dashboard/projects/${projectId}`}
          className="text-white/40 hover:text-white transition-colors mt-4 block text-[10px] font-black uppercase tracking-widest"
        >
          ← Back to Tasks
        </Link>
      </div>
    );
  }

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { role: { in: [UserRole.EMPLOYEE, UserRole.ADMIN] } },
        { id: task.project.managerId },
      ],
    },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  });

  const assignedUserIds = task.members.map((m) => m.userId);

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen text-white flex flex-col items-center selection:bg-red-500/30">
      <div className="w-full max-w-4xl bg-[#131313]/80 backdrop-blur-xl border border-white/5 shadow-2xl rounded-[2rem] p-6 md:p-10 transition-all hover:border-white/10">
        <header className="mb-10 flex flex-col items-start gap-2 border-b border-white/10 pb-6">
          <Link
            href={`/dashboard/projects/${projectId}`}
            className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest mb-6 group w-fit"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Mission Parameters
          </Link>

          <h1 className="text-4xl md:text-5xl font-black uppercase leading-[0.9] tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
            Reconfigure Task
          </h1>
          
          <div className="flex items-center gap-3 mt-4">
            <span className="h-[2px] w-8 bg-red-500/50" />
            <p className="text-white/40 text-[11px] font-black uppercase tracking-[0.2em]">
              Target Operation <span className="text-white italic ml-1">{task.project.name}</span>
            </p>
          </div>
        </header>

        <div className="w-full relative overflow-hidden">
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