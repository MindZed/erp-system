// src/app/dashboard/projects/archive/page.tsx

import { getArchivedProjects } from "@/actions/project/project.actions";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import RestoreProjectButton from "@/app/components/crud/RestoreProjectButton";
import Link from "next/link";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import MindzedTableControls from "@/app/components/MindzedTableControls";

interface ArchivePageProps {
  searchParams: Promise<{
    search?: string;
  }>;
}

export default async function ProjectArchivePage({ searchParams }: ArchivePageProps) {
  const { search } = await searchParams;

  const session = await auth();
  const currentUserId = session?.user?.id;
  const currentRole = (session?.user as any)?.role as UserRole;
  const isAdmin = currentRole === UserRole.ADMIN;

  // Only pass search now
  const archivedProjects = await getArchivedProjects({ search });

  return (
    <div className="p-8 text-white bg-zBlack min-h-screen">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-end mb-10">
        <div>
          <h1 className="text-3xl font-black uppercase leading-none">
            Project <span className="text-zGrey-3">Archive</span>
          </h1>
          <p className="text-zGrey-3 text-[12px] font-black uppercase tracking-widest mt-2 italic">
            Search name, client, or reason for extraction.
          </p>
        </div>
        <Link
          href="/dashboard/projects"
          className="bg-zGrey-1 border border-zGrey-2 text-[10px] text-zGrey-3 py-3.5 px-6 rounded-xl hover:bg-zGrey-2 hover:text-white transition-all font-black uppercase tracking-widest"
        >
          ← Back to Live Projects
        </Link>
      </div>

      {/* --- SINGLE ROW SEARCH SECTION --- */}
      <div className="mb-10 bg-zGrey-1/20 p-6 rounded-[2.5rem] border border-zGrey-2/50">
        <div className="w-full">
          <MindzedTableControls
            placeholder="Search by Project, Client, or Archive Reason..."
            filterKey="archive_search" // dummy key as we use 'search' param
            searchWidth="w-full" // Make it full width for better readability
            options={[]}
            showReset={true}
          />
        </div>
      </div>

      {/* ARCHIVE TABLE */}
      <div className="bg-zGrey-1 shadow-2xl overflow-hidden rounded-2xl border border-zGrey-2">
        {archivedProjects.length === 0 ? (
          <div className="p-20 text-center text-zGrey-3 text-xs font-black uppercase italic tracking-widest">
            {search ? `No records found for "${search}"` : "The archive is currently empty."}
          </div>
        ) : (
          <table className="min-w-full divide-y divide-zGrey-2">
            <thead className="bg-zBlack/50 text-zGrey-3 uppercase tracking-widest text-[12px] font-black">
              <tr>
                <th className="px-6 py-4 text-left">Project Identity</th>
                <th className="px-6 py-4 text-left">Lead Entity</th>
                <th className="px-6 py-4 text-left">Archived Date</th>
                <th className="px-6 py-4 text-left">Extraction Reason</th>
                <th className="px-6 py-4 text-center">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zGrey-2/30">
              {archivedProjects.map((project) => {
                const canRestore = isAdmin || project.managerId === currentUserId;

                return (
                  <tr key={project.id} className="hover:bg-zBlack/20 transition-colors opacity-70 hover:opacity-100 group">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-black uppercase tracking-wide">
                      {isAdmin ? (
                        <Link href={`/dashboard/projects/${project.id}`} className="text-white group-hover:text-primaryRed transition-colors">
                          {project.name}
                        </Link>
                      ) : (
                        <span className="text-white">{project.name}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-zGrey-3 uppercase">
                      {project.client.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zGrey-3">
                      {project.deletedAt ? new Date(project.deletedAt).toLocaleDateString("en-GB") : "N/A"}
                    </td>
                    <td className="px-6 py-4 text-[11px] text-zGrey-3 italic font-medium max-w-xs truncate" title={project.deleteReason || ""}>
                      {project.deleteReason || "No reason provided"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex justify-center items-center gap-3">
                        {canRestore ? (
                          <RestoreProjectButton projectId={project.id} />
                        ) : (
                          <span className="text-[9px] font-black uppercase text-zGrey-2">Access Denied</span>
                        )}
                        {isAdmin && (
                          <>
                            <span className="text-zGrey-2">|</span>
                            <DeleteTargetButton
                              targetId={project.id}
                              target="project"
                              targetName={project.name}
                              isPermanent={true}
                              className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-red-900/50 transition-all text-white"
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}