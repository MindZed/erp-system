// src/app/dashboard/projects/[projectId]/edit/page.tsx

import prisma from "@/lib/prisma";
import Link from "next/link";
import { getProjectFormInitData } from "@/actions/project.actions";
import { redirect } from "next/navigation";
import ProjectForm from "../../components/ProjectForm";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";

export const metadata = {
  title: "Edit Project | MindZed ERP",
  description: "Edit existing project details, timeline, and assignments.",
};

export default async function EditProjectPage(props: any) {
  // 1. Await params for Next.js 15 compatibility
  const { projectId } = await props.params;

  let project, clients, managers, currentUser;

  // --- DATA FETCHING ---
  try {
    const [projectData, initData] = await Promise.all([
      prisma.project.findUnique({
        where: { id: projectId },
        select: {
          id: true,
          name: true,
          description: true,
          clientId: true,
          managerId: true,
          startDate: true,
          endDate: true,
          status: true,
          statusReason: true,
          priority: true,
          progress: true,
        },
      }),
      getProjectFormInitData(),
    ]);

    project = projectData;
    clients = initData.clients;
    managers = initData.managers;
    currentUser = initData.currentUser;

  } catch (error) {
    console.error("EDIT_PROJECT_PAGE_ERROR", error);
    redirect("/dashboard/projects");
  }

  // --- 2. THEMED "NOT FOUND" HANDLING ---
  if (!project) {
    return (
      <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center justify-center">
        <div className="bg-zGrey-1 p-10 rounded-3xl border border-zGrey-2 shadow-2xl text-center max-w-lg">
          <h1 className="text-3xl font-black uppercase text-primaryRed mb-4 italic">Project Not Found</h1>
          <p className="text-zGrey-3 text-sm font-bold uppercase tracking-widest mb-8">
            The ID <span className="text-white font-mono">{projectId.slice(-8)}</span> is not in our records.
          </p>
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-2 bg-zBlack border border-zGrey-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white hover:text-zBlack transition-all"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 w-4" /> Return to Directory
          </Link>
        </div>
      </div>
    );
  }

  // --- 3. DATA SERIALIZATION ---
  const initialProject = {
    ...project,
    startDate: project.startDate ? project.startDate.toISOString() : null,
    endDate: project.endDate ? project.endDate.toISOString() : null,
  };

  // --- 4. CLEAN RENDER (NO DUPLICATE HEADER) ---
  return (
    <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center">
      <div className="w-full max-w-4xl mt-4">
        {/* The Header (Edit Project: Name) and Back Link 
            are now handled INSIDE this ProjectForm component.
        */}
        <ProjectForm
          initialProject={initialProject}
          clients={clients}
          managers={managers}
          currentUser={currentUser}
        />
      </div>
    </div>
  );
}