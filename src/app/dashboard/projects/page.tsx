import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, ProjectStatus, Priority } from "@prisma/client";
import Link from "next/link";
import { BasilAdd } from "@/app/components/Svgs/svgs";
import ProjectNotificationBar from "./components/ProjectNotificationBar";
import MindzedTableControls from "@/app/components/MindzedTableControls";
import { redirect } from "next/navigation";
import ProjectTableClient from "./components/ProjectTableClient";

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
      tasks: {
        where: { isArchived: false },
        select: { price: true, invoiceId: true },
      },
    },
  });

  const filterLabelClass = "inline-flex gap-2 text-[10px] text-white/40 font-black uppercase tracking-[0.2em] italic text-right min-w-[70px]";

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-transparent selection:bg-red-500/30">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-6">
        <div>
          <h1 className="inline-flex gap-3 text-5xl md:text-6xl font-black uppercase tracking-tighter items-center">
            Project <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Action</span>
            <span className="text-2xl text-white/30 ml-2 font-bold tracking-widest">({projects.length})</span>
          </h1>

          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Tactical Execution & Deliverable Tracking
          </p>
        </div>

        {/* TOP ACTION GROUP */}
        <div className="flex items-center gap-4">
          {isManagerOrAdmin && (
            <>
              <Link 
                href="/dashboard/projects/archive" 
                className="bg-black/40 backdrop-blur-md border border-white/10 text-white/60 py-3.5 px-6 rounded-xl hover:bg-white/10 hover:border-white/30 hover:text-white transition-all font-black uppercase tracking-widest text-[10px] flex items-center gap-2"
              >
                View Archive
              </Link>
              <Link 
                href="/dashboard/projects/new" 
                className="bg-gradient-to-r from-red-600 to-rose-600 text-xs text-white py-3.5 px-6 rounded-xl hover:from-red-500 hover:to-rose-500 transition-all flex items-center justify-center gap-2 font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1"
              >
                <BasilAdd className="h-5 w-5" /> Initialize Project
              </Link>
            </>
          )}
        </div>
      </div>

      {/* --- HORIZONTAL FILTER SECTION --- */}
      <div className="flex flex-col xl:flex-row gap-8 mb-10 bg-[#131313]/80 backdrop-blur-xl p-6 rounded-[2rem] border border-white/5 justify-between">
        {/* LEFT: SEARCH BAR */}
        <div className="w-full xl:w-1/3 shrink-0">
          <MindzedTableControls
            placeholder="Search projects..."
            filterKey="priority"
            searchWidth="w-full"
            options={[]}
            showReset={true}
          />
        </div>

        {/* RIGHT: FILTERS */}
        <div className="flex flex-col sm:flex-row gap-6 xl:gap-8 w-full xl:w-auto items-start sm:items-end xl:justify-end">
          <div className="flex flex-col sm:flex-row text-sm items-start sm:items-center gap-2 w-full sm:w-auto">
            <span className={`${filterLabelClass}`}>Priority</span>
            <MindzedTableControls
              filterKey="priority"
              hideSearch={true}
              options={[
                { label: "Urgent", value: "URGENT", colorClass: "text-red-500 bg-red-500/20 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]" },
                { label: "High", value: "HIGH", colorClass: "text-orange-400 bg-orange-500/10 border-orange-500/30" },
                { label: "Medium", value: "MEDIUM", colorClass: "text-blue-400 bg-blue-400/10 border-blue-400/30" },
                { label: "Low", value: "LOW", colorClass: "text-white/40 bg-black/40 border-white/10" },
              ]}
            />
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
            <span className={filterLabelClass}>Status</span>
            <MindzedTableControls
              filterKey="status"
              hideSearch={true}
              options={[
                { label: "Active", value: "ACTIVE", colorClass: "text-blue-400 bg-blue-500/10 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.2)]" },
                { label: "On Hold", value: "ON_HOLD", colorClass: "text-amber-400 bg-amber-500/10 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]" },
                { label: "Pending", value: "PENDING", colorClass: "text-white/40 bg-black/40 border-white/10" },
                { label: "Completed", value: "COMPLETED", colorClass: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30" },
                { label: "Delayed", value: "DELAYED", colorClass: "text-orange-400 bg-orange-500/10 border-orange-500/30" },
              ]}
            />
          </div>
        </div>
      </div>

      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      {/* TABLE SECTION */}
      <div className="bg-[#131313]/80 backdrop-blur-xl shadow-2xl overflow-hidden rounded-[2rem] border border-white/5 transition-all duration-300 hover:border-white/10">
        <table className="min-w-full divide-y divide-white/5">
          <thead className="bg-black/40 text-white/40 uppercase tracking-[0.2em] text-[10px] font-black border-b border-white/10">
            <tr>
              <th className="px-6 py-5 text-left">Project</th>
              <th className="px-6 py-5 text-left">Client / Lead</th>
              <th className="px-6 py-5 text-center">Status</th>
              <th className="px-6 py-5 text-center">Priority</th>
              <th className="px-6 py-5 text-center">Progress</th>
              {isManagerOrAdmin && <th className="px-6 py-5 text-right">Financials</th>}
              <th className="px-6 py-5 text-center">Actions</th>
            </tr>
          </thead>
          <ProjectTableClient projects={projects} isManagerOrAdmin={isManagerOrAdmin} />
        </table>
      </div>
    </div>
  );
}