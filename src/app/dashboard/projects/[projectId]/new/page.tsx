// src/app/dashboard/projects/[projectId]/new/page.tsx

import prisma from "@/lib/prisma";
import TaskCreateModeSwitcher from "../components/TaskCreateModeSwitcher";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";

export const metadata = {
  title: "Initialize Task | MindZed ERP",
  description: "Add a new task to a project in the ERP system.",
};

export default async function NewTaskPage(props: any) {
  const params = await Promise.resolve(props.params);
  const { projectId } = params;

  const resolvedSearchParams = await Promise.resolve(props.searchParams ?? {});
  const modeParam = typeof resolvedSearchParams?.mode === "string" ? resolvedSearchParams.mode : undefined;
  const initialMode = modeParam === "bulk" ? "bulk" : "single";

  const session = await auth();
  const userRole = (session?.user as any)?.role as UserRole;

  if (
    !session?.user ||
    (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER)
  ) {
    redirect(`/dashboard/projects/${projectId}`);
  }

  const currentUserId = session.user.id;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      managerId: true,
      startDate: true,
      endDate: true, // ✅ FETCHED PROJECT DEADLINE
    },
  });

  if (!project) {
    redirect("/dashboard/projects");
  }

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { role: UserRole.EMPLOYEE },
        { id: project.managerId },
      ],
    },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  });

  const assignees = users.map((u) => ({
    id: u.id,
    name: u.name ?? "Unnamed User",
    role: u.role,
  }));

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen text-white flex flex-col items-center selection:bg-red-500/30">
      <div className="w-full max-w-4xl bg-[#131313]/80 backdrop-blur-xl border border-white/5 shadow-2xl rounded-[2rem] p-6 md:p-10 transition-all hover:border-white/10">
        <header className="mb-10 flex flex-col items-start gap-2 border-b border-white/10 pb-6">
          <Link
            href={`/dashboard/projects/${projectId}`}
            className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest group w-fit mb-2"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
            Back to project
          </Link>

          <h1 className="text-4xl md:text-5xl font-black uppercase leading-[0.9] tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
            Initialize Task
          </h1>
          
          <div className="flex items-center gap-3 mt-1">
            <span className="h-0.5 w-8 bg-red-500/50" />
            <p className="text-white/40 text-[11px] font-black uppercase tracking-[0.2em]">
              Target Operation <span className="text-white italic ml-1">{project.name}</span>
            </p>
          </div>
        </header>

        <TaskCreateModeSwitcher
          projectId={project.id}
          projectName={project.name}
          assignees={assignees}
          currentUserId={currentUserId}
          projectStartDate={project.startDate}
          projectEndDate={project.endDate}
          initialMode={initialMode}
        />
      </div>
    </div>
  );
}