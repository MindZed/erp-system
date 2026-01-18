import { getArchivedProjects } from "@/actions/project.actions";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import RestoreProjectButton from "@/app/components/crud/RestoreProjectButton";
import Link from "next/link";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";

export default async function ProjectArchivePage() {
  const session = await auth();
  const currentUserId = session?.user?.id;
  const currentRole = (session?.user as any)?.role as UserRole;

  const archivedProjects = await getArchivedProjects();

  return (
    <div className="px-8 text-white bg-zBlack min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold uppercase">Project Archives</h1>
          <p className="text-gray-400 text-sm italic">Review and manage archived records.</p>
        </div>
        <Link
          href="/dashboard/projects"
          className="bg-zGrey-2 text-xs py-2 px-4 rounded-xl hover:bg-zGrey-3 transition border border-zGrey-3"
        >
          ← Back to Projects
        </Link>
      </div>

      <div className="bg-zGrey-1 shadow overflow-hidden sm:rounded-lg">
        {archivedProjects.length === 0 ? (
          <p className="p-10 text-center text-gray-500">The archive is currently empty.</p>
        ) : (
          <table className="min-w-full divide-y divide-zGrey-2">
            <thead className="bg-zGrey-2 text-white uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-3 text-left font-medium">Project Name</th>
                <th className="px-6 py-3 text-left font-medium">Client</th>
                <th className="px-6 py-3 text-left font-medium">Archived Date</th>
                <th className="px-6 py-3 text-left font-medium">Reason</th>
                <th className="px-6 py-3 text-center font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-zGrey-1 divide-y divide-zGrey-2">
              {archivedProjects.map((project) => {
                // ✅ RBAC Logic
                const isAdmin = currentRole === UserRole.ADMIN;
                const isProjectManager = project.manager.id === currentUserId;
                const canRestore = isAdmin || isProjectManager;

                return (
                  <tr key={project.id} className="opacity-80 hover:opacity-100 transition">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold">
                      {/* ✅ ADMIN ONLY: Clickable link to check details before permanent deletion */}
                      {isAdmin ? (
                        <Link
                          href={`/dashboard/projects/${project.id}`}
                          className="text-white hover:text-primaryRed hover:font-bold transition"
                        >
                          {project.name}
                        </Link>
                      ) : (
                        // Managers see plain text
                        <span className="text-white">{project.name}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-normal text-gray-400">
                      {project.client.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-normal">
                      {project.deletedAt
                        ? new Date(project.deletedAt).toLocaleDateString("en-GB")
                        : "N/A"}
                    </td>
                    <td
                      className="px-6 py-4 text-sm font-light text-gray-400 italic max-w-xs truncate"
                      title={project.deleteReason || ""}
                    >
                      {project.deleteReason || "N/A"}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <div className="flex justify-center items-center space-x-2">
                        {/* 1. RESTORE BUTTON: Admin OR the specific Project Manager */}
                        {canRestore ? (
                          <RestoreProjectButton projectId={project.id} />
                        ) : (
                          <span className="text-[10px] text-zGrey-3 uppercase">View Only</span>
                        )}

                        {/* 2. PERMANENT DELETE: ADMIN ONLY */}
                        {isAdmin && (
                          <>
                            <span className="text-gray-600">|</span>
                            <DeleteTargetButton
                              targetId={project.id}
                              target="project"
                              targetName={project.name}
                              isPermanent={true} // ✅ THIS TRIGGERS THE DANGER POPUP
                              className="p-1 bg-zGrey-2 rounded-md hover:bg-zGrey-3/50 text-xs"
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