import prisma from "@/lib/prisma";
import Link from "next/link";
import ProjectNotificationBar from "../components/ProjectNotificationBar";
import { UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import React from "react";
import TaskRowClient from "./components/TaskRowClient";
import TaskPrices from "../components/TaskPrices";
import CompletePending from "./components/CompletePending";
import ProjectGanttChart from "./components/ProjectGanttChart";
import BillingOverviewPanel from "./components/BillingOverviewPanel";
import ExternalDependenciesPanel from "./components/ExternalDependenciesPanel";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

export default async function ProjectDetailPage(props: any) {
  const { projectId } = await props.params;
  const resolvedSearchParams = await props.searchParams;
  const { status, name, message, action } = resolvedSearchParams || {};

  if (!projectId || typeof projectId !== "string") redirect("/dashboard/projects");

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const userRole = (session.user as any).role as UserRole;
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  const projectRaw = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      description: true,
      progress: true,
      status: true,
      statusReason: true,
      priority: true,
      startDate: true,
      endDate: true,
      isArchived: true,
      deleteReason: true,
      deletedAt: true,
      budgetAmount: true, quoteDiscount: true, executionBudget: true,
      currency: true,
      manager: { select: { id: true, name: true } },
      client: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      tasks: {
        where: { isArchived: false },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          statusReason: true,
          startDate: true,
          endDate: true,
          updatedAt: true,
          price: true,
          estimatedHours: true,
          plannedAmount: true,
          milestone: { select: { name: true } },
          prerequisites: { select: { prerequisite: { select: { name: true, status: true } } } },
          invoiceId: true,
          members: { select: { user: { select: { id: true, name: true } } } },
          createdBy: { select: { id: true, name: true } },
          subtasks: {
            where: { isArchived: false },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              name: true,
              description: true,
              status: true,
              endDate: true,
              updatedAt: true,
              assignedTo: { select: { id: true, name: true } },
              createdBy: { select: { id: true, name: true } },
            },
          },
        },
      },
      invoices: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          totalAmount: true,
          amountPaid: true,
          createdAt: true,
        },
      },
      externalDependencies: {
        where: { isArchived: false },
      },
    },
  });

  const project = projectRaw as any;

  if (!project) {
    return (
      <div className="p-8 bg-background min-h-screen text-text-primary flex flex-col items-center justify-center">
        <h1 className="text-2xl font-display font-semibold mb-2">Project Not Found</h1>
        <p className="text-text-muted text-sm mb-6">The requested project could not be located in the ledger.</p>
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-elevated border border-border-subtle text-text-primary text-xs font-medium hover:border-border-strong transition-all"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Back to Projects Directory</span>
        </Link>
      </div>
    );
  }

  const canManageTasks = isManagerOrAdmin && !project.isArchived;

  const employeeTasks =
    userRole === UserRole.EMPLOYEE
      ? project.tasks.filter(
          (task: any) =>
            task.members.some((m: any) => m.user.id === userId) ||
            task.subtasks.some((st: any) => st.assignedTo?.id === userId)
        )
      : project.tasks;

  const displayedTasks = employeeTasks;

  const allocated = projectRaw?.tasks.reduce((n,t)=>n+(t.plannedAmount??0),0) ?? 0;
  const totalQuoted =
    project.budgetAmount ??
    project.tasks.reduce((sum: number, t: any) => sum + (t.price || 0), 0);
  const totalBilled = project.tasks
    .filter((t: any) => t.invoiceId)
    .reduce((sum: number, t: any) => sum + (t.price || 0), 0);
  const totalUnbilled = project.tasks
    .filter((t: any) => !t.invoiceId && t.price)
    .reduce((sum: number, t: any) => sum + (t.price || 0), 0);

  const formatDate = (date?: Date | null) => {
    if (!date) return "---";
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getInitials = (name?: string | null) => {
    if (!name) return "MZ";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const projectCode = `PRJ-MZ-${project.id.slice(-6).toUpperCase()}`;

  return (
    <div className="p-4 md:p-8 bg-background min-h-screen text-text-primary selection:bg-primary-container selection:text-text-primary">
      <ProjectNotificationBar status={status} name={name} message={message} action={action} />

      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* 1. BREADCRUMB & HEADER BANNER */}
        <div className="flex flex-col space-y-3">
          <div className="flex items-center gap-2 font-data-mono text-xs text-text-muted">
            <Link href="/dashboard/projects" className="hover:text-text-secondary transition-colors">
              Projects
            </Link>
            <span className="text-border-strong">/</span>
            <span className="text-text-secondary">{project.client?.name ?? "Client"}</span>
            <span className="text-border-strong">/</span>
            <span className="text-primary font-medium tracking-tight">
              {project.name} ({projectCode})
            </span>
          </div>

          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6 pb-2">
            {/* Left: Project Title & Metadata Pills */}
            <div className="flex flex-col space-y-2.5">
              <div>
                <h1 className="font-display font-semibold text-[32px] text-text-primary tracking-tight leading-tight">
                  {project.name}
                </h1>
                <div className="w-10 h-[3px] bg-primary-container rounded-full mt-2" />
              </div>

              {/* Metadata Pills Row */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {/* Client */}
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-card border border-border-subtle text-text-secondary text-xs">
                  <span className="material-symbols-outlined text-[15px] text-text-muted">domain</span>
                  <span>
                    Client: <strong className="text-text-primary font-medium">{project.client?.name ?? "Unknown"}</strong>
                  </span>
                </div>

                {/* Team Lead */}
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-card border border-border-subtle text-text-secondary text-xs">
                  <div className="w-4 h-4 rounded-full bg-primary-container flex items-center justify-center text-[9px] font-mono text-text-primary font-bold">
                    {getInitials(project.manager?.name)}
                  </div>
                  <span>
                    Lead: <strong className="text-text-primary font-medium">{project.manager?.name ?? "Unassigned"}</strong>
                  </span>
                </div>

                {/* Status Badge */}
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-status-success/10 border border-status-success/30 text-status-success text-xs font-semibold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
                  <span>{project.status.replace("_", " ")}</span>
                </div>

                {/* Priority */}
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-status-warning/10 border border-status-warning/30 text-status-warning text-xs font-semibold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-warning" />
                  <span>{project.priority} Priority</span>
                </div>

                {/* Currency Preference */}
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-card border border-border-subtle text-text-muted font-mono text-xs">
                  <span className="material-symbols-outlined text-[14px]">currency_rupee</span>
                  <span className="text-text-secondary">{project.currency || "INR"} Base</span>
                </div>

                {/* Target Completion */}
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-card border border-border-subtle text-text-secondary font-mono text-xs">
                  <span className="material-symbols-outlined text-[14px] text-text-muted">event</span>
                  <span>
                    Target: <strong className="text-text-primary">{formatDate(project.endDate)}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Action CTAs */}
            <div className="flex items-center gap-2.5 shrink-0 pt-1">
              {isManagerOrAdmin && (
                <>
                  <Link
                    href={`/dashboard/projects/${project.id}/edit`}
                    className="h-9 px-3.5 rounded-lg bg-surface-elevated hover:bg-surface-card border border-border-strong text-text-secondary hover:text-text-primary text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[16px]">tune</span>
                    <span>Project Settings</span>
                  </Link>

                  <DeleteTargetButton
                    targetId={project.id}
                    target="project"
                    targetName={project.name}
                    className="h-9 px-3.5 rounded-lg bg-surface-elevated hover:bg-status-danger/10 border border-border-strong text-text-secondary hover:text-status-danger text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  />
                </>
              )}

              {canManageTasks && (
                <Link
                  href={`/dashboard/projects/${project.id}/new`}
                  className="h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover text-text-primary font-semibold text-xs flex items-center gap-1.5 shadow-[0_2px_8px_rgba(228,0,20,0.35)] transition-all active:translate-y-px"
                >
                  <span className="material-symbols-outlined text-[17px]">add</span>
                  <span>New Task</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* 2. OVERVIEW SUMMARY STRIP */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-surface-card rounded-xl border border-border-subtle divide-y sm:divide-y-0 sm:divide-x divide-border-subtle shadow-sm overflow-hidden">
          <div className="p-4 flex flex-col justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Project Description
            </span>
            <p className="text-xs text-text-secondary mt-2 line-clamp-2">
              {project.description || "No description provided for this engagement."}
            </p>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Delivery Progress
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display font-semibold text-2xl text-text-primary">
                {project.progress}%
              </span>
              <span className="font-data-mono text-xs text-text-muted">
                {project.tasks.length} Deliverables
              </span>
            </div>
            <div className="w-full bg-surface-elevated h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-action-red h-full rounded-full transition-all"
                style={{ width: `${project.progress}%` }}
              />
            </div>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Execution Timeline
            </span>
            <div className="mt-2 font-data-mono text-xs text-text-primary flex items-center gap-1.5">
              <span>{formatDate(project.startDate)}</span>
              <span className="text-text-muted">→</span>
              <span className="font-medium text-action-red">{formatDate(project.endDate)}</span>
            </div>
            <span className="text-[11px] text-text-muted mt-1">Milestone delivery schedule</span>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Financial Status
            </span>
            <div className="mt-2 font-data-mono font-semibold text-lg text-text-primary">
              <CurrencyValue value={totalQuoted} currency={project.currency || "INR"} />
            </div>
            <span className="text-[11px] text-status-success font-data-mono">
              Billed: <CurrencyValue value={totalBilled} currency={project.currency || "INR"} />
            </span>
          </div>
        </div>

        {(userRole === "ADMIN" || (userRole === "MANAGER" && userId === project.manager.id)) && (
          <section className="rounded-xl border border-border-subtle p-5">
            <h2 className="font-semibold mb-3">Project finances · {project.currency} before tax</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries({
                "Original price": project.budgetAmount == null ? null : project.budgetAmount + project.quoteDiscount,
                "Client discount": project.quoteDiscount,
                "Agreed price": project.budgetAmount,
                "Outside execution budget": project.budgetAmount == null || project.executionBudget == null ? null : project.budgetAmount-project.executionBudget,
                "Execution budget": project.executionBudget,
                "Allocated to tasks": allocated,
                "Remaining for AI": project.executionBudget == null ? null : Math.max(0,project.executionBudget-allocated),
              }).map(([label,value])=><div key={label}><div className="text-xs text-text-muted">{label}</div>
                <div className="font-semibold">{value == null ? "Not set" : Number(value).toLocaleString("en-IN",{maximumFractionDigits:2})}</div></div>)}
            </div>
          </section>
        )}
        {/* 3. FINANCIAL LEDGER & DEPENDENCIES */}
        {isManagerOrAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BillingOverviewPanel
              invoices={project.invoices}
              totalQuoted={totalQuoted}
              totalUnbilled={totalUnbilled}
              currency={project.currency || "INR"}
              projectId={project.id}
            />
            <ExternalDependenciesPanel
              projectId={project.id}
              userRole={userRole}
              dependencies={project.externalDependencies || []}
            />
          </div>
        )}

        {/* 4. DELIVERY TIMELINE / GANTT */}
        <section className="bg-surface-card border border-border-subtle rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-border-subtle mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-2 rounded-full bg-primary-container" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-text-primary">
                Delivery Milestones &amp; Timeline
              </h2>
              <span className="px-2 py-0.5 rounded bg-surface-panel border border-border-subtle text-text-muted font-mono text-xs">
                {project.progress}% Completed
              </span>
            </div>
          </div>
          <ProjectGanttChart
            tasks={displayedTasks}
            projectStartDate={project.startDate}
            projectEndDate={project.endDate}
          />
        </section>

        {(userRole === UserRole.ADMIN || userId === project.manager.id) && projectRaw?.tasks.some(t => t.milestone) && (
          <details className="p-5 rounded-xl border border-border-subtle bg-surface-card">
            <summary className="cursor-pointer font-semibold">Delivery plan · Milestones and estimates</summary>
            {projectRaw.tasks.filter(t => t.milestone).map(t => (
              <div key={t.id} className="mt-4 pt-3 border-t border-white/10 text-sm">
                <p className="text-text-muted">{t.milestone?.name}</p>
                <Link className="hover:underline" href={`/dashboard/projects/${project.id}/${t.id}`}>{t.name}</Link>
                {t.estimatedHours !== null && <span> · {t.estimatedHours}h</span>}
                {t.plannedAmount !== null && <span> · {project.currency} {t.plannedAmount.toLocaleString()} planned</span>}
                {t.prerequisites.map(({ prerequisite: dep }) => <p key={dep.name} className="text-text-muted">Depends on {dep.name} · {dep.status}</p>)}
              </div>
            ))}
          </details>
        )}

        {/* 5. TASK LIST TABLE */}
        <div className="bg-surface-panel rounded-xl border border-border-subtle shadow-xl overflow-hidden flex flex-col">
          <div className="p-4 bg-[#0A0A0A] border-b border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display font-semibold text-lg text-text-primary">
                Deliverable Tasks
              </h2>
              <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle text-text-muted font-data-mono text-xs">
                {displayedTasks.length} Tasks
              </span>
            </div>

            {canManageTasks && (
              <div className="flex flex-wrap items-center gap-2">
                {projectRaw && (userRole === UserRole.ADMIN || userId === project.manager.id) &&
                  project.status !== "CANCELLED" && projectRaw.tasks.some(t => !t.invoiceId) && (
                  <TaskPrices projectId={projectId} currency={project.currency}
                    rows={projectRaw.tasks.filter(t => !t.invoiceId).map(t => ({
                      id: t.id, name: t.name, planned: t.plannedAmount, price: t.price, updatedAt: t.updatedAt.toISOString(),
                    }))} />
                )}
                {userRole === UserRole.ADMIN && !["COMPLETED","CANCELLED"].includes(project.status) &&
                  projectRaw?.tasks.some(t => t.status === "PENDING") && <CompletePending projectId={projectId} />}
                {(userRole === UserRole.ADMIN || userId === project.manager.id) && !["COMPLETED","CANCELLED"].includes(project.status) && (
                  <Link href={`/dashboard/projects/assistant?project=${project.id}`} className="h-8 px-3 inline-flex items-center rounded-lg border border-red-400/30 bg-red-500/10 text-xs text-red-200">Generate tasks with AI</Link>
                )}
                <Link
                  href={`/dashboard/projects/${project.id}/new?mode=bulk`}
                  className="h-8 px-3 rounded-lg bg-surface-elevated hover:bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">table_rows</span>
                  <span>Bulk Entry</span>
                </Link>

                <Link
                  href={`/dashboard/projects/${project.id}/new`}
                  className="h-8 px-3 rounded-lg bg-action-red hover:bg-action-red-hover text-text-primary text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  <span>New Task</span>
                </Link>
              </div>
            )}
          </div>

          <div className="overflow-x-auto w-full">
            {displayedTasks.length === 0 ? (
              <div className="p-16 text-center">
                <span className="material-symbols-outlined text-[36px] text-text-muted mb-2">task_alt</span>
                <p className="text-sm font-medium text-text-primary">No tasks assigned yet</p>
                <p className="text-xs text-text-muted mt-1">
                  Add deliverables to this project to track delivery milestones and billing.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse select-text">
                <thead>
                  <tr className="h-10 bg-[#0A0A0A] text-text-muted font-label-sm text-[11px] uppercase tracking-wider border-b border-border-subtle">
                    <th className="px-5 py-2 font-semibold">Task &amp; Deliverable</th>
                    <th className="px-4 py-2 font-semibold">Assigned Team Members</th>
                    <th className="px-4 py-2 font-semibold">Status</th>
                    {isManagerOrAdmin && (
                      <th className="px-4 py-2 font-semibold">
                        Billing ({project.currency || "INR"})
                      </th>
                    )}
                    <th className="px-4 py-2 font-semibold">Author</th>
                    <th className="px-4 py-2 font-semibold">Target / Updated</th>
                    <th className="px-4 py-2 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedTasks.map((task: any) => (
                    <TaskRowClient
                      key={task.id}
                      task={{
                        ...task,
                        assignedUsers: task.members.map((m: any) => m.user),
                      }}
                      projectId={project.id}
                      userId={userId}
                      userRole={userRole}
                      isManagerOrAdmin={isManagerOrAdmin && !project.isArchived}
                      currency={project.currency || "INR"}
                    />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
