import prisma from "@/lib/prisma";
import Link from "next/link";
import { getProjectFormInitData } from "@/actions/project/project.actions";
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
          budgetAmount: true, quoteDiscount: true, executionBudget: true,
          currency: true,
        },
      }),
      getProjectFormInitData(),
    ]);

    project = projectData;
    clients = initData.clients;
    managers = initData.managers;
    currentUser = initData.currentUser;

  } catch (error: any) {
    // TACTICAL SHIELD: Detect the Next.js internal redirect signal
    // Prevents "NEXT_REDIRECT" from cluttering VS Code logs during security extraction
    if (error.message === "NEXT_REDIRECT") {
      throw error;
    }

    console.error("EDIT_PROJECT_PAGE_ERROR", error);
    redirect("/dashboard/projects");
  }

  // --- 2. THEMED "NOT FOUND" HANDLING ---
  if (!project) {
    return (
      <div className="p-8 bg-transparent min-h-screen text-white flex flex-col items-center justify-center selection:bg-red-500/30">
        <div className="bg-[#131313]/80 backdrop-blur-xl p-10 rounded-[2rem] border border-white/5 shadow-2xl text-center max-w-lg">
          <h1 className="text-3xl font-black uppercase text-red-500 mb-4 italic tracking-widest drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
            Project Not Found
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-8">
            The ID <span className="text-white font-mono">{projectId.slice(-8)}</span> is not in our records.
          </p>
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-2 bg-black/40 border border-white/10 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all"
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

  // --- 4. CLEAN RENDER ---
  return (
    <div className="p-8 bg-transparent min-h-screen text-white flex flex-col items-center selection:bg-red-500/30">
      <div className="w-full max-w-4xl mt-4">
        <ProjectForm
          initialProject={initialProject}
          clients={clients}
          managers={managers}
          currentUser={currentUser}
        />
      </div>
      
      {/* SYSTEM FOOTER */}
      <div className="mt-16 text-center opacity-70 pb-10">
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/40">
          MindZed Tactical • Edit Module v2.0
        </p>
      </div>
    </div>
  );
}