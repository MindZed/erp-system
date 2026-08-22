import { getProjectFormInitData } from "@/actions/project/project.actions";
import { redirect } from "next/navigation";
import ProjectFormClientWrapper from "../components/ProjectFormClientWrapper";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Initialize Project | MindZed ERP",
  description: "Add a new project with all necessary details and roles.",
};

export default async function NewProjectPage() {
  let clients, managers, currentUser;

  try {
    const data = await getProjectFormInitData();
    clients = data.clients;
    managers = data.managers;
    currentUser = data.currentUser;
  
  } catch (error: any) {
    // TACTICAL SHIELD: Manually catch the Next.js redirect signal
    // This prevents the "NEXT_REDIRECT" error from cluttering your console logs
    if (error.message === "NEXT_REDIRECT") {
      throw error;
    }

    console.error("NEW_PROJECT_PAGE_ERROR", error);
    redirect("/dashboard/projects");
  }

  // --- SAFETY CHECK ---
  if (!clients || !managers || !currentUser) {
    redirect("/dashboard/projects");
  }

  return (
    <div className="p-8 bg-transparent min-h-screen text-white flex flex-col items-center selection:bg-red-500/30">
      <div className="w-full max-w-4xl mt-4">
          <ProjectFormClientWrapper
            clients={clients}
            managers={managers}
            currentUser={currentUser}
          />
      </div>

      <div className="mt-16 text-center opacity-70 pb-10">
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/40">
          MindZed Enterprise Architecture • Project Module v2.0
        </p>
      </div>
    </div>
  );
}