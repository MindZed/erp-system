// src/app/dashboard/projects/page.tsx

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, ProjectStatus, Priority } from "@prisma/client";
import Link from "next/link";
import { BasilAdd, AkarIconsEdit, RiBuilding2Fill } from "@/app/components/Svgs/svgs";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import ProjectNotificationBar from "./components/ProjectNotificationBar";
import MindzedTableControls from "@/app/components/MindzedTableControls";
import { redirect } from "next/navigation";

interface ProjectListPageProps {
  searchParams: Promise<{
    status?: string;
    priority?: string;
    search?: string;
    name?: string;
    message?: string;
    action?: string;
  }>;
}

export default async function ProjectListPage({ searchParams }: ProjectListPageProps) {
  const { status, priority, search, name, message, action } = await searchParams;

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const userRole = (session.user as any).role as UserRole;
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  const whereClause: any = {
    isArchived: false,
    AND: [
      userRole === UserRole.EMPLOYEE
        ? { tasks: { some: { members: { some: { userId } } } } }
        : userRole === UserRole.MANAGER
          ? { OR: [{ managerId: userId }, { tasks: { some: { members: { some: { userId } } } } }] }
          : {},
      priority ? { priority: priority as Priority } : {},
      status ? { status: status as ProjectStatus } : {},
      search ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { client: { name: { contains: search, mode: 'insensitive' } } }
        ]
      } : {}
    ]
  };

  const projects = await prisma.project.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    include: {
      client: { select: { name: true } },
      manager: { select: { name: true } },
    }
  });

  const statusStyles: Record<ProjectStatus, string> = {
    PENDING: "border-zGrey-3 text-zGrey-3 bg-zGrey-3/10",
    ACTIVE: "border-blue-500 text-blue-500 bg-blue-500/10",
    COMPLETED: "border-green-500 text-green-500 bg-green-500/10",
    ON_HOLD: "border-amber-500 text-amber-500 bg-amber-500/10",
    DELAYED: "border-orange-600 text-orange-600 bg-orange-600/10",
    CANCELLED: "border-primaryRed text-primaryRed bg-primaryRed/10",
  };

  const priorityStyles: Record<Priority, string> = {
    LOW: "border-zGrey-3 text-zGrey-3 bg-zGrey-3/5",
    MEDIUM: "border-blue-400 text-blue-400 bg-blue-400/5",
    HIGH: "border-orange-500 text-orange-500 bg-orange-500/5",
    URGENT: "border-primaryRed text-primaryRed bg-primaryRed/10 shadow-[0_0_8px_rgba(237,28,36,0.2)]",
  };

  const filterLabelClass = "inline-flex gap-2 text-[9px] text-zGrey-3 font-black uppercase tracking-widest italic text-right min-w-[70px]";

  return (
    <div className="p-8 text-white bg-zBlack min-h-screen">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="inline-flex items-center gap-2 text-3xl font-black uppercase leading-none">
            Project
            <span className="text-primaryRed">Action</span>
            <span className="text-zGrey-3 text-3xl">({projects.length})</span>
          </h1>

          <p className="text-zGrey-3 text-[12px] font-black uppercase tracking-widest mt-2 italic">
            Tactical Execution & Deliverable Tracking
          </p>
        </div>

        {/* TOP ACTION GROUP */}
        <div className="flex items-center gap-3">
          {isManagerOrAdmin && (
            <>
              <Link 
                href="/dashboard/projects/archive" 
                className="bg-zGrey-1 border border-zGrey-2 text-[10px] text-zGrey-3 py-3.5 px-6 rounded-xl hover:bg-zGrey-2 hover:text-white transition-all font-black uppercase tracking-widest flex items-center gap-2"
              >
                View Archive
              </Link>
              <Link 
                href="/dashboard/projects/new" 
                className="bg-primaryRed text-[10px] text-white py-3.5 px-6 rounded-xl hover:bg-red-700 transition-all font-black uppercase tracking-widest flex items-center gap-2"
              >
                <BasilAdd className="h-5 w-5" /> Initialize Project
              </Link>
            </>
          )}
        </div>
      </div>

      {/* --- HORIZONTAL FILTER SECTION --- */}
      <div className="flex flex-col lg:flex-row gap-8 mb-10 bg-zGrey-1/20 p-6 rounded-[2.5rem] border border-zGrey-2/50 items-center justify-between">

        {/* LEFT: SEARCH BAR */}
        <div className="w-full lg:w-[600px] shrink-0">
          <MindzedTableControls
            placeholder="Search projects..."
            filterKey="priority"
            searchWidth="md:w-full"
            options={[]}
            showReset={true}
          />
        </div>

        {/* RIGHT: FILTERS */}
        <div className="flex-1 flex flex-col gap-4 w-full items-end">
          <div className="flex items-center gap-4">
            <span className={filterLabelClass}>Priority</span>
            <MindzedTableControls
              filterKey="priority"
              hideSearch={true}
              options={[
                { label: "Urgent", value: "URGENT", colorClass: "bg-primaryRed" },
                { label: "High", value: "HIGH", colorClass: "bg-orange-500" },
                { label: "Medium", value: "MEDIUM", colorClass: "bg-blue-400" },
                { label: "Low", value: "LOW", colorClass: "bg-zGrey-3" },
              ]}
            />
          </div>

          <div className="flex items-center gap-4">
            <span className={filterLabelClass}>Status</span>
            <MindzedTableControls
              filterKey="status"
              hideSearch={true}
              options={[
                { label: "Active", value: "ACTIVE", colorClass: "bg-blue-500" },
                { label: "On Hold", value: "ON_HOLD", colorClass: "bg-amber-500" },
                { label: "Pending", value: "PENDING", colorClass: "bg-zGrey-2" },
                { label: "Completed", value: "COMPLETED", colorClass: "bg-green-500" },
                { label: "Delayed", value: "DELAYED", colorClass: "bg-orange-600" },
              ]}
            />
          </div>
        </div>
      </div>

      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      {/* TABLE SECTION */}
      <div className="bg-zGrey-1 shadow-2xl overflow-hidden rounded-2xl border border-zGrey-2">
        <table className="min-w-full divide-y divide-zGrey-2">
          <thead className="bg-zBlack/50 text-zGrey-3 uppercase tracking-widest text-[12px] font-black">
            <tr>
              <th className="px-6 py-4 text-left">Project</th>
              <th className="px-6 py-4 text-left">Client / Lead</th>
              <th className="px-6 py-4 text-center">Status</th>
              <th className="px-6 py-4 text-center">Priority</th>
              <th className="px-6 py-4 text-center">Progress</th>
              <th className="px-6 py-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zGrey-2/30">
            {projects.length > 0 ? projects.map((project) => (
              <tr key={project.id} className="hover:bg-zBlack/20 transition-colors group">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <Link
                      href={`/dashboard/projects/${project.id}`}
                      className="text-md font-black text-white uppercase tracking-wide group-hover:text-primaryRed transition-colors"
                      style={{ wordSpacing: "0.2em" }}
                    >
                      {project.name}
                    </Link>

                    <span className="text-[11px] text-zGrey-3 font-bold mt-1 opacity-60">
                      Due: {project.endDate ? new Date(project.endDate).toLocaleDateString("en-GB", { day: '2-digit', month: 'short' }) : "---"}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="inline-flex gap-1 flex-col text-sm font-bold text-white uppercase tracking-wide">
                    <span style={{ wordSpacing: "0.2em" }}>
                      {project.client.name}
                    </span>

                    <span className="text-[12px] text-zGrey-3 opacity-70 italic font-medium lowercase">
                      manager: {project.manager.name}
                    </span>
                  </div>

                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <span className={`px-3 py-1 text-[11px] font-black rounded-full border tracking-wider uppercase italic ${statusStyles[project.status]}`}>
                    {project.status.replace("_", " ")}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <span className={`px-3 py-1 text-[11px] font-black rounded-full border tracking-wider uppercase italic ${priorityStyles[project.priority]}`}>
                    {project.priority}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col items-center">
                    <div className="w-24 bg-zBlack border border-zGrey-2 rounded-full h-1.5 overflow-hidden mb-1">
                      <div className="bg-primaryRed h-full shadow-[0_0_8px_rgba(237,28,36,0.5)]" style={{ width: `${project.progress}%` }}></div>
                    </div>
                    <span className="text-[12px] font-black text-zGrey-3 font-mono">{project.progress}%</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="flex justify-center items-center gap-2">
                    <Link href={`/dashboard/projects/${project.id}`} className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-primaryRed text-white transition-all"><RiBuilding2Fill className="h-4 w-4" /></Link>
                    {isManagerOrAdmin && (
                      <>
                        <Link href={`/dashboard/projects/${project.id}/edit`} className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-white hover:text-zBlack transition-all"><AkarIconsEdit className="h-4 w-4" /></Link>
                        <DeleteTargetButton targetId={project.id} className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-red-900/50 transition-all" target="project" targetName={project.name} />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={6} className="px-6 py-20 text-center text-zGrey-3 text-xs font-black uppercase italic tracking-widest">No results matched your filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}