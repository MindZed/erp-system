import { getArchivedProjects } from "@/actions/project/project.actions";
import Link from "next/link";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import ArchiveTableClient from "../components/ArchiveTableClient";
import MindzedTableControls from "@/app/components/MindzedTableControls";

interface ArchivePageProps {
  searchParams: Promise<{
    search?: string;
  }>;
}

export default async function ProjectArchivePage({ searchParams }: ArchivePageProps) {
  const { search } = await searchParams;

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const currentUserId = session.user.id;
  const currentRole = (session.user as any)?.role as UserRole;
  const isAdmin = currentRole === UserRole.ADMIN;

  const archivedProjects = await getArchivedProjects({ search });

  return (
    <div className="p-4 md:p-8 text-text-primary bg-background min-h-screen selection:bg-primary-container selection:text-text-primary">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Breadcrumb & Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 font-body-sm text-body-sm text-text-muted">
              <Link href="/dashboard/projects" className="hover:text-text-secondary transition-colors">
                Projects
              </Link>
              <span>/</span>
              <span className="text-text-primary font-medium">Archive Vault</span>
            </div>
            <div className="relative pt-1">
              <h1 className="font-headline-lg text-headline-lg text-text-primary tracking-tight font-display">
                Project Archive Vault
              </h1>
              <div className="w-10 h-[3px] bg-primary-container rounded-full mt-2" />
            </div>
            <p className="font-body-md text-body-md text-text-secondary max-w-2xl mt-0.5">
              Non-destructive cold storage. Historical deliverables, billing records, and audit trails remain permanently intact.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start md:self-auto">
            <Link
              href="/dashboard/projects"
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-surface-elevated border border-border-subtle text-text-secondary hover:text-text-primary hover:bg-surface-card hover:border-border-strong transition-all font-label-md text-label-md shadow-sm"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Back to Active Projects</span>
            </Link>
          </div>
        </div>

        {/* Non-Destructive Storage Notice Banner */}
        <div className="rounded-xl p-4 bg-surface-card border border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-container" />
          <div className="flex items-start gap-3.5 pl-2">
            <div className="w-8 h-8 rounded-lg bg-primary-container/20 flex items-center justify-center shrink-0 text-primary mt-0.5 border border-border-accent/40">
              <span className="material-symbols-outlined text-[20px]">verified_user</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="font-headline-sm text-headline-sm text-text-primary">
                  Zero Permanent Hard Deletes Policy
                </span>
                <span className="px-2 py-0.5 rounded-full bg-status-success/10 text-status-success border border-status-success/20 font-data-mono text-[10px] uppercase font-semibold">
                  Immutable Cold Ledger
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-text-secondary max-w-3xl leading-relaxed">
                Archived projects are never deleted. All client contracts, subtasks, invoices, and audit logs are preserved for compliance. Restoring a project instantly returns it to active operations.
              </p>
            </div>
          </div>
        </div>

        {/* Filter & Search Dock */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 bg-surface-card border border-border-subtle rounded-xl shadow-sm">
          <div className="flex-1 max-w-md">
            <MindzedTableControls
              placeholder="Search by project name, client, or reason..."
              filterKey="archive_search"
              searchWidth="w-full"
              options={[]}
              showReset={true}
            />
          </div>
          <div className="flex items-center gap-2 self-end lg:self-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-surface-panel border border-border-subtle text-text-muted font-data-mono text-data-mono text-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-status-info" />
              <span className="text-text-primary font-semibold">{archivedProjects.length}</span> Archived Records
            </div>
          </div>
        </div>

        {/* Archive Table Container */}
        <div className="bg-surface-panel rounded-xl border border-border-subtle shadow-xl overflow-hidden flex flex-col">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse select-text">
              <thead>
                <tr className="h-10 bg-[#0A0A0A] text-text-muted font-label-sm text-[11px] uppercase tracking-wider border-b border-border-subtle">
                  <th className="px-5 min-w-[260px] font-semibold">Project Identity &amp; Code</th>
                  <th className="px-4 min-w-[190px] font-semibold">Client &amp; Lead</th>
                  <th className="px-4 min-w-[120px] font-semibold">Archived Date</th>
                  <th className="px-4 min-w-[140px] font-semibold">Archived By</th>
                  <th className="px-4 min-w-[280px] font-semibold">Reason &amp; Retention Notes</th>
                  <th className="px-4 min-w-[160px] text-right font-semibold">Lifetime Quoted</th>
                  <th className="px-5 min-w-[150px] text-right font-semibold">Operations</th>
                </tr>
              </thead>
              <ArchiveTableClient
                projects={archivedProjects}
                isAdmin={isAdmin}
                currentUserId={currentUserId}
              />
            </table>
          </div>

          <div className="h-12 px-4 bg-[#0A0A0A] border-t border-border-subtle flex items-center justify-between text-text-muted text-[12px]">
            <span>
              Showing <span className="text-text-primary font-medium">{archivedProjects.length}</span> records in cold storage
            </span>
            <div className="font-data-mono text-[11px] text-text-muted">
              MindZed Infinity ERP • Cold Storage Vault
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
