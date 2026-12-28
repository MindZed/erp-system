// src/app/dashboard/projects/[projectId]/new/page.tsx

import prisma from "@/lib/prisma";
import TaskCreateModeSwitcher from "../components/TaskCreateModeSwitcher";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";

export const metadata = {
  title: "New Task | MindZed ERP",
  description: "Add a new task deliverable to the project.",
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
      endDate: true,
    },
  });

  if (!project) {
    redirect("/dashboard/projects");
  }

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { role: { in: [UserRole.EMPLOYEE, UserRole.ADMIN] } },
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
    <div className="p-4 md:p-8 bg-background min-h-screen text-text-primary selection:bg-primary-container selection:text-text-primary">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Breadcrumb & Title */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 font-data-mono text-xs text-text-muted">
            <Link href="/dashboard/projects" className="hover:text-text-secondary transition-colors">
              Projects
            </Link>
            <span className="text-border-strong">/</span>
            <Link href={`/dashboard/projects/${project.id}`} className="hover:text-text-secondary transition-colors truncate max-w-xs">
              {project.name}
            </Link>
            <span className="text-border-strong">/</span>
            <span className="text-primary font-medium">+ New Task</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div>
              <h1 className="font-display text-[30px] font-semibold text-text-primary tracking-tight leading-tight">
                New Task Entry
              </h1>
              <div className="w-10 h-[3px] bg-primary-container rounded-full mt-2" />
              <p className="font-body-md text-body-md text-text-secondary mt-1.5">
                Assign deliverables, configure billing rates, and define milestone schedules for{" "}
                <strong className="text-text-primary font-medium">{project.name}</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Task Form & Mode Switcher */}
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
