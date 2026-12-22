import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, ProjectStatus, Priority } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import ProjectNotificationBar from "./components/ProjectNotificationBar";
import ProjectTableClient from "./components/ProjectTableClient";
import ProjectToolbarClient from "./components/ProjectToolbarClient";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface ProjectListPageProps {
  searchParams: Promise<{
    status?: string;
    priority?: string;
    currency?: string;
    search?: string;
    name?: string;
    message?: string;
    action?: string;
  }>;
}

export default async function ProjectListPage({ searchParams }: ProjectListPageProps) {
  const { status, priority, currency, search, name, message, action } = await searchParams;

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const userRole = (session.user as any).role as UserRole;
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  // Base scope for current user's visibility
  const baseWhere: any = {
    isArchived: false,
    ...(userRole === UserRole.EMPLOYEE
      ? { tasks: { some: { members: { some: { userId } } } } }
      : userRole === UserRole.MANAGER
      ? { OR: [{ managerId: userId }, { tasks: { some: { members: { some: { userId } } } } }] }
      : {}),
  };

  // Filtered scope
  const filteredWhere: any = {
    ...baseWhere,
    AND: [
      priority && priority !== "ALL" ? { priority: priority as Priority } : {},
      status && status !== "ALL" ? { status: status as ProjectStatus } : {},
      currency && currency !== "ALL" ? { currency } : {},
      search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { client: { name: { contains: search, mode: "insensitive" } } },
              { manager: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {},
    ],
  };

  // Fetch all active projects for aggregate metrics
  const [allActiveProjects, filteredProjects] = await Promise.all([
    prisma.project.findMany({
      where: baseWhere,
      select: {
        id: true,
        status: true,
        priority: true,
        budgetAmount: true,
        currency: true,
        tasks: {
          where: { isArchived: false },
          select: { price: true, invoiceId: true },
        },
      },
    }),
    prisma.project.findMany({
      where: filteredWhere,
      orderBy: { createdAt: "desc" },
      include: {
        client: { select: { name: true } },
        manager: { select: { name: true } },
        tasks: {
          where: { isArchived: false },
          select: { price: true, invoiceId: true },
        },
      },
    }),
  ]);

  // Aggregate Metrics calculation
  const totalActiveEngagements = allActiveProjects.length;
  const inFlightCount = allActiveProjects.filter((p) => p.status === "ACTIVE").length;
  const pendingCount = allActiveProjects.filter((p) => p.status === "PENDING").length;

  const onScheduleCount = allActiveProjects.filter(
    (p) => p.status === "ACTIVE" || p.status === "COMPLETED"
  ).length;
  const velocityRate = totalActiveEngagements > 0 ? Math.round((onScheduleCount / totalActiveEngagements) * 100) : 100;

  const milestoneRiskCount = allActiveProjects.filter(
    (p) => p.priority === "URGENT" || p.status === "DELAYED" || p.status === "ON_HOLD"
  ).length;
  const urgentCount = allActiveProjects.filter((p) => p.priority === "URGENT").length;
  const delayedCount = allActiveProjects.filter((p) => p.status === "DELAYED" || p.status === "ON_HOLD").length;

  const totalQuotedINR = allActiveProjects.reduce((sum, p) => {
    const val = p.budgetAmount || p.tasks.reduce((tSum, t) => tSum + (t.price || 0), 0);
    // Standard conversion estimate if currency differs
    if (p.currency === "USD") return sum + val * 86.5;
    if (p.currency === "EUR") return sum + val * 92.0;
    return sum + val;
  }, 0);

  const totalQuotedUSD = Math.round(totalQuotedINR / 86.5);
  const totalQuotedEUR = Math.round(totalQuotedINR / 92.0);

  return (
    <div className="p-4 md:p-8 min-h-screen text-text-primary bg-background selection:bg-primary-container selection:text-text-primary">
      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* PAGE HEADER BAND */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <h1 className="font-display text-[30px] font-semibold leading-none tracking-tight text-text-primary">
                Projects Directory
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-card border border-border-subtle text-text-muted font-data-mono text-[11px] uppercase tracking-wider">
                v2.0 Active Ledger
              </span>
            </div>
            <div className="w-10 h-[3px] bg-primary-container mt-2.5 mb-2 rounded-full" />
            <p className="font-body-md text-body-md text-text-secondary">
              Manage agency client engagements, delivery milestones, and multi-currency billing budgets.
            </p>
          </div>

          {/* Actions Toolbar */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
            <Link
              href="/dashboard/projects/archive"
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-surface-elevated border border-border-subtle text-text-secondary hover:text-text-primary hover:border-border-strong text-[13px] font-medium transition-all shadow-sm"
            >
              <span className="material-symbols-outlined text-[17px] text-text-muted">archive</span>
              <span>View Archive</span>
            </Link>

            <button
              type="button"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-text-primary text-[13px] font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[17px] text-text-muted">download</span>
              <span>Export CSV</span>
            </button>

            {isManagerOrAdmin && <Link href="/dashboard/projects/assistant" className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-red-400/30 bg-red-500/10 text-sm text-red-200"><span className="material-symbols-outlined text-base">auto_awesome</span>Create with AI</Link>}
            {isManagerOrAdmin && (
              <Link
                href="/dashboard/projects/new"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover text-text-primary text-[13px] font-semibold transition-all shadow-[0_2px_8px_rgba(228,0,20,0.35)] active:translate-y-px"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>New Project</span>
              </Link>
            )}
          </div>
        </div>

        {/* UNIFIED METRIC / SUMMARY RAIL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-surface-card rounded-xl border border-border-subtle divide-y sm:divide-y-0 sm:divide-x divide-border-subtle shadow-sm overflow-hidden">
          {/* Metric 1 */}
          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-muted">
              <span className="font-label-sm text-[11px] uppercase tracking-wider font-semibold">
                Total Active Engagements
              </span>
              <span className="material-symbols-outlined text-[16px]">folder_open</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display font-semibold text-[26px] text-text-primary leading-none">
                {totalActiveEngagements}
              </span>
              <span className="font-label-md text-label-md text-text-secondary font-medium">In Flight</span>
            </div>
            <div className="mt-2 text-text-muted font-body-sm text-[11px]">
              {inFlightCount} active · {pendingCount} in planning
            </div>
          </div>

          {/* Metric 2 */}
          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-muted">
              <span className="font-label-sm text-[11px] uppercase tracking-wider font-semibold">
                Delivery Cadence
              </span>
              <span className="material-symbols-outlined text-[16px] text-status-success">verified</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display font-semibold text-[26px] text-status-success leading-none">
                {onScheduleCount}
              </span>
              <span className="font-label-md text-label-md text-status-success font-medium">On Schedule</span>
            </div>
            <div className="mt-2 text-text-muted font-body-sm text-[11px]">
              {velocityRate}% aggregate on-time velocity
            </div>
          </div>

          {/* Metric 3 */}
          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-muted">
              <span className="font-label-sm text-[11px] uppercase tracking-wider font-semibold">
                Milestone Risk
              </span>
              <span className="material-symbols-outlined text-[16px] text-status-warning">report_problem</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display font-semibold text-[26px] text-status-warning leading-none">
                {milestoneRiskCount}
              </span>
              <span className="font-label-md text-label-md text-status-warning font-medium">Attention Required</span>
            </div>
            <div className="mt-2 text-text-muted font-body-sm text-[11px]">
              {urgentCount} urgent priority · {delayedCount} blocked / hold
            </div>
          </div>

          {/* Metric 4 */}
          <div className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-text-muted">
              <span className="font-label-sm text-[11px] uppercase tracking-wider font-semibold">
                Total Quoted Value
              </span>
              <span className="material-symbols-outlined text-[16px] text-primary">account_balance_wallet</span>
            </div>
            <div className="mt-2 flex flex-col">
              <div className="font-data-mono font-semibold text-[19px] text-text-primary tracking-tight">
                <CurrencyValue value={totalQuotedINR} currency="INR" />
              </div>
              <div className="font-data-mono text-[12px] text-text-muted mt-0.5">
                USD: <CurrencyValue value={totalQuotedUSD} currency="USD" /> · EUR:{" "}
                <CurrencyValue value={totalQuotedEUR} currency="EUR" />
              </div>
            </div>
          </div>
        </div>

        {/* FILTER & SEARCH TOOLBAR DOCK */}
        <ProjectToolbarClient
          totalCount={allActiveProjects.length}
          filteredCount={filteredProjects.length}
        />

        {/* HIGH-DENSITY ENTERPRISE DATA TABLE */}
        <div className="bg-surface-panel rounded-xl border border-border-subtle shadow-xl overflow-hidden flex flex-col">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse select-text">
              <thead>
                <tr className="h-10 bg-[#0A0A0A] text-text-muted font-label-sm text-[11px] uppercase tracking-wider border-b border-border-subtle">
                  <th className="px-4 py-2 font-semibold">Project &amp; Code</th>
                  <th className="px-4 py-2 font-semibold">Client &amp; Lead</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                  <th className="px-4 py-2 font-semibold">Priority</th>
                  <th className="px-4 py-2 font-semibold min-w-[140px]">Progress</th>
                  <th className="px-4 py-2 font-semibold text-right min-w-[190px]">Quoted vs Billed</th>
                  <th className="px-4 py-2 font-semibold min-w-[110px]">Target Date</th>
                  <th className="px-4 py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <ProjectTableClient
                projects={filteredProjects as any}
                isManagerOrAdmin={isManagerOrAdmin}
              />
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="h-12 px-4 bg-[#0A0A0A] border-t border-border-subtle flex items-center justify-between text-text-muted text-[12px]">
            <span>
              Showing <span className="text-text-primary font-medium">{filteredProjects.length}</span> of{" "}
              <span className="text-text-primary font-medium">{allActiveProjects.length}</span> active projects
            </span>
            <div className="font-data-mono text-[11px] text-text-muted">
              MindZed Infinity ERP • Projects Ledger v2.0
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
