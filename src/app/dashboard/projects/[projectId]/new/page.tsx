// src/app/dashboard/projects/[projectId]/new/page.tsx

import prisma from "@/lib/prisma";
import TaskForm from "../components/TaskForm";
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
            Initialize <span className="text-primaryRed">Task</span>
          </h1>
          
          <div className="flex items-center gap-3 mt-4">
            <span className="h-[2px] w-8 bg-primaryRed" />
            <p className="text-zGrey-3 text-[11px] font-black uppercase tracking-[0.2em]">
              Target Operation <span className="text-white italic ml-1">{project.name}</span>
            </p>
          </div>
        </header>

        <div className="bg-zGrey-1 w-full p-8 md:p-10 rounded-3xl border border-zGrey-2 shadow-2xl relative overflow-hidden">
          <TaskForm
            projectId={project.id}
            projectName={project.name}
            assignees={assignees}
            currentUserId={currentUserId}
            projectEndDate={project.endDate} // ✅ PASSED TO FORM
          />
        </div>
      </div>
    </div>
  );
}