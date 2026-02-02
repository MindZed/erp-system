// src/app/dashboard/projects/new/page.tsx

import { getProjectFormInitData } from "@/actions/project.actions";
import { redirect } from "next/navigation";
import ProjectFormClientWrapper from "../components/ProjectFormClientWrapper";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Initialize Project | MindZed ERP",
  description: "Add a new project with all necessary details and roles.",
};

/**
 * NEW PROJECT INITIALIZATION PAGE
 * Minimal Server Component: Fetches data and delegates UI to the themed Form.
 */
export default async function NewProjectPage() {
  
  let clients, managers, currentUser;

  // --- DATA FETCHING ---
  try {
    const data = await getProjectFormInitData();
    clients = data.clients;
    managers = data.managers;
    currentUser = data.currentUser;
  
  } catch (error) {
    console.error("NEW_PROJECT_PAGE_ERROR", error);
    redirect("/dashboard/projects");
  }

  // --- SAFETY CHECK ---
  if (!clients || !managers || !currentUser) {
    redirect("/dashboard/projects");
  }

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center">
      
      {/* Main Form Wrapper 
          The Header and Back Link are now inside ProjectForm 
      */}
      <div className="w-full max-w-4xl mt-4">
          <ProjectFormClientWrapper
            clients={clients}
            managers={managers}
            currentUser={currentUser}
          />
      </div>

      {/* SYSTEM FOOTER */}
      <div className="mt-16 text-center opacity-70 pb-10">
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-zGrey-3">
          MindZed Enterprise Architecture • Project Module v2.0
        </p>
      </div>
    </div>
  );
}