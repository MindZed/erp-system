import { getArchivedProjects } from "@/actions/project/project.actions";
import Link from "next/link";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import MindzedTableControls from "@/app/components/MindzedTableControls";
import ArchiveTableClient from "../components/ArchiveTableClient";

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

  const archivedProjects = await getArchivedProjects({ search });

  return (
    <div className="p-4 md:p-8 text-white bg-transparent min-h-screen selection:bg-red-500/30">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="inline-flex gap-3 text-5xl md:text-6xl font-black uppercase tracking-tighter items-center">
            Project <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Archive</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2 italic">
            Search name, client, or reason for extraction.
          </p>
        </div>
        <Link
          href="/dashboard/projects"
          className="bg-black/40 backdrop-blur-md border border-white/10 text-white/60 py-3.5 px-6 rounded-xl hover:bg-white/10 hover:border-white/30 hover:text-white transition-all font-black uppercase tracking-widest text-[10px] flex items-center gap-2 group"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Back to Live Projects
        </Link>
      </div>

      {/* --- SINGLE ROW SEARCH SECTION --- */}
      <div className="mb-10 bg-[#131313]/80 backdrop-blur-xl p-6 rounded-[2rem] border border-white/5">
        <div className="w-full">
          <MindzedTableControls
            placeholder="Search by Project, Client, or Archive Reason..."
            filterKey="archive_search" 
            searchWidth="w-full"
            options={[]}
            showReset={true}
          />
        </div>
      </div>

      {/* ARCHIVE TABLE */}
      <div className="bg-[#131313]/80 backdrop-blur-xl shadow-2xl overflow-hidden rounded-[2rem] border border-white/5 transition-all duration-300 hover:border-white/10">
        <table className="min-w-full divide-y divide-white/5">
          <thead className="bg-black/40 text-white/40 uppercase tracking-[0.2em] text-[10px] font-black border-b border-white/10">
            <tr>
              <th className="px-6 py-5 text-left">Project Identity</th>
              <th className="px-6 py-5 text-left">Lead Entity</th>
              <th className="px-6 py-5 text-left">Archived Date</th>
              <th className="px-6 py-5 text-left">Extraction Reason</th>
              <th className="px-6 py-5 text-center">Operations</th>
            </tr>
          </thead>
          <ArchiveTableClient projects={archivedProjects} isAdmin={isAdmin} currentUserId={currentUserId} />
        </table>
      </div>
    </div>
  );
}