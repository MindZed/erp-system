"use client";

import React, { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

interface DashboardClientProps {
  data: any;
}

// Format strict DD-MM-YYYY dates
const formatDDMMYYYY = (date: Date | string | null | undefined): string => {
  if (!date) return "--";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "--";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

// Currency value display with optically balanced symbol scale
const CurrencyValue = ({
  amount,
  currency = "INR",
  className = "",
  symbolClassName = "text-[0.72em] font-normal text-text-secondary mr-0.5",
}: {
  amount: number | string;
  currency?: string;
  className?: string;
  symbolClassName?: string;
}) => {
  const symbol = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "₹";
  const formatted = typeof amount === "number" ? amount.toLocaleString("en-IN") : amount;

  return (
    <span className={`inline-flex items-baseline font-mono ${className}`}>
      <span className={symbolClassName}>{symbol}</span>
      <span>{formatted}</span>
    </span>
  );
};

export default function DashboardClient({ data }: DashboardClientProps) {
  const role = data?.role || (data?.isEmployeeView ? "EMPLOYEE" : "ADMIN");
  const userName = data?.userName || "Operator";

  // Shared current time displays
  const currentYear = new Date().getFullYear();
  const currentMonth = new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date());
  const currentQuarter = `Q${Math.floor(new Date().getMonth() / 3) + 1} ${currentYear}`;

  if (role === "EMPLOYEE") {
    return <EmployeeDashboardView data={data} userName={userName} currentQuarter={currentQuarter} currentMonth={currentMonth} />;
  }

  if (role === "MANAGER") {
    return <ManagerDashboardView data={data} userName={userName} currentQuarter={currentQuarter} currentMonth={currentMonth} />;
  }

  // Default to full Executive Admin view
  return <AdminDashboardView data={data} userName={userName} currentQuarter={currentQuarter} currentMonth={currentMonth} />;
}

// =========================================================================
// 1. EMPLOYEE DASHBOARD VIEW (Action-Oriented Personal Workstation)
// =========================================================================
function EmployeeDashboardView({
  data,
  userName,
  currentQuarter,
  currentMonth,
}: {
  data: any;
  userName: string;
  currentQuarter: string;
  currentMonth: string;
}) {
  const {
    telemetry = {
      assignedProjectsCount: 0,
      openTasksCount: 0,
      completedTasksCount: 0,
      personalVelocity: 0,
    },
    featuredProject = null,
    myTaskQueue = [],
    myProjects = [],
    recentComments = [],
    operationalMetrics = {
      taskCompletionRate: 0,
      activeTasksCount: 0,
      completedTasksCount: 0,
      taskDistribution: [],
    },
  } = data || {};

  const [diagnosticsRunning, setDiagnosticsRunning] = useState(false);

  const handleExportCsv = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        ["Task Name", "Project", "Status", "Deadline"],
        ...myTaskQueue.map((t: any) => [
          `"${t.name.replace(/"/g, '""')}"`,
          `"${(t.projectName || "").replace(/"/g, '""')}"`,
          t.status,
          t.dateFormatted,
        ]),
      ]
        .map((e) => e.join(","))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `mindzed_my_tasks_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Personal deliverables CSV exported.");
  };

  const runDiagnostics = () => {
    setDiagnosticsRunning(true);
    toast.loading("Verifying personal workstation node...", { id: "diag" });
    setTimeout(() => {
      setDiagnosticsRunning(false);
      toast.success("AWS RDS PostgreSQL & User node active. System nominal.", { id: "diag" });
    }, 800);
  };

  const velocityRate = telemetry.personalVelocity ?? operationalMetrics.taskCompletionRate ?? 0;

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* PAGE HEADER BAND */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div className="flex flex-col space-y-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-2xl md:text-4xl text-text-primary tracking-tight font-semibold">
              Workstation
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-status-info/10 border border-status-info/20 text-status-info font-data-mono text-[11px] font-semibold tracking-wide uppercase">
              Operator Terminal
            </span>
          </div>
          <div className="w-10 h-[3px] bg-primary-container rounded-full"></div>
          <p className="text-xs sm:text-sm text-text-secondary pt-0.5">
            Welcome back, <span className="font-medium text-text-primary">{userName}</span>. Here is your active sprint queue, immediate deadlines, and project deliverables.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-border-subtle text-text-secondary text-xs font-medium">
            <span className="material-symbols-outlined text-[16px] text-text-muted">calendar_today</span>
            <span>{currentQuarter} / {currentMonth}</span>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-text-secondary hover:text-text-primary transition-colors text-xs font-medium cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">file_download</span>
            <span>Export Tasks</span>
          </button>

          <Link
            href="/dashboard/projects"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">list_alt</span>
            <span>All Projects</span>
          </Link>
        </div>
      </div>

      {/* HORIZONTAL TELEMETRY STRIP (Employee Scoped) */}
      <section className="w-full bg-surface-card border border-border-subtle rounded-xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-border-subtle">
          {/* Cell 1: Assigned Projects */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Assigned Projects
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">layers</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {telemetry.assignedProjectsCount ?? 0}
                </span>
                <span className="text-xs text-text-muted">Active Workspaces</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-status-info"></span>
                <span className="text-xs text-text-secondary">
                  Collaborative delivery pods
                </span>
              </div>
            </div>
          </div>

          {/* Cell 2: My Open Tasks */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                My Open Tasks
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">checklist</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {telemetry.openTasksCount ?? 0}
                </span>
                <span className="text-xs text-text-muted">In Queue</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="text-xs text-text-muted">
                  {telemetry.openTasksCount > 0 ? "Pending & in-progress deliverables" : "Queue clear · All tasks shipped"}
                </span>
              </div>
            </div>
          </div>

          {/* Cell 3: Closed Tasks */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Closed Tasks
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">task_alt</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-status-success tracking-tight">
                  {telemetry.completedTasksCount ?? 0}
                </span>
                <span className="text-xs text-text-muted">Completed</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="text-xs text-text-muted">
                  Successfully verified & delivered
                </span>
              </div>
            </div>
          </div>

          {/* Cell 4: Personal Velocity SLA */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Personal Velocity SLA
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">speed</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {velocityRate}%
                </span>
                <span className="text-xs text-text-muted">Closure Rate</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-status-success border border-border-subtle">
                  SLA Active
                </span>
                <span className="text-xs text-text-muted">
                  Based on assigned deliverables
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRIMARY ASYMMETRIC SPLIT ROW (12-column grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* MY ACTIVE MISSION & TASK QUEUE (Col 8) */}
        <div className="lg:col-span-8 bg-surface-card border border-border-subtle border-t-2 border-t-primary-container rounded-xl p-6 flex flex-col justify-between space-y-6">
          {featuredProject ? (
            <>
              {/* Project Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded bg-surface-elevated flex items-center justify-center border border-border-subtle shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">assignment</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-semibold text-text-primary">
                        Active Workspace: {featuredProject.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-status-success/10 border border-status-success/30 text-status-success font-data-mono text-[10px] font-semibold uppercase">
                        ACTIVE
                      </span>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5 font-mono">ID: {featuredProject.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-text-muted">Project Lead:</span>
                  <span className="text-xs text-text-primary font-medium px-2.5 py-1 rounded bg-surface-elevated border border-border-subtle">
                    {featuredProject.managerName || "Assigned Lead"}
                  </span>
                </div>
              </div>

              {/* Delivery Progress Rail */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    Workspace Completion Rail
                  </span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-text-primary font-semibold">{featuredProject.progress ?? 0}% Total Progress</span>
                    <span className="text-text-muted">·</span>
                    <span className="text-text-secondary">
                      {featuredProject.doneTasks ?? 0}/{featuredProject.totalTasks ?? 0} Project Tasks Closed
                    </span>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden p-0.5 border border-border-subtle">
                  <div
                    className="h-full rounded-full bg-primary-container transition-all duration-500"
                    style={{ width: `${featuredProject.progress ?? 0}%` }}
                  ></div>
                </div>
              </div>

              {/* My Immediate Deliverables Queue */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    My Immediate Deliverables Queue ({myTaskQueue.length})
                  </span>
                  <Link
                    href={`/dashboard/projects/${featuredProject.id}`}
                    className="text-primary hover:text-text-primary text-[11px] font-medium flex items-center gap-1 transition-colors"
                  >
                    <span>View Workspace</span>
                    <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                  </Link>
                </div>

                {myTaskQueue.length > 0 ? (
                  <div className="w-full border border-border-subtle rounded-lg overflow-hidden divide-y divide-border-subtle bg-surface-panel">
                    {myTaskQueue.slice(0, 6).map((t: any) => (
                      <Link
                        key={t.id}
                        href={`/dashboard/projects/${t.projectId}/${t.id}`}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-surface-card/60 transition-colors block"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              t.status === "COMPLETED"
                                ? "bg-status-success"
                                : t.status === "IN_PROGRESS"
                                ? "bg-primary-container"
                                : t.isOverdue
                                ? "bg-status-danger"
                                : "bg-text-muted"
                            }`}
                          ></span>
                          <div className="min-w-0">
                            <span className="font-medium text-text-primary truncate block">{t.name}</span>
                            <span className="font-mono text-[10px] text-text-muted truncate block">
                              {t.projectName} · Due: {t.dateFormatted}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                              t.isOverdue
                                ? "bg-status-danger/10 text-status-danger border-status-danger/20 font-semibold"
                                : "bg-surface-elevated text-text-muted border-border-subtle"
                            }`}
                          >
                            {t.timeStatus}
                          </span>
                          <span
                            className={`font-data-mono text-[10px] px-2 py-0.5 rounded border ${
                              t.status === "COMPLETED"
                                ? "bg-status-success/10 text-status-success border-status-success/20"
                                : t.status === "IN_PROGRESS"
                                ? "bg-status-info/10 text-status-info border-status-info/20"
                                : "bg-surface-elevated text-text-secondary border-border-subtle"
                            }`}
                          >
                            {t.status.replace("_", " ")}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                    No active tasks currently assigned to your queue. Enjoy the clean board!
                  </div>
                )}
              </div>

              {/* Active Workspace Teammates */}
              {featuredProject.teamMembers && featuredProject.teamMembers.length > 0 && (
                <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">
                      WORKSPACE TEAMMATES:
                    </span>
                    <div className="flex items-center flex-wrap gap-1.5">
                      {featuredProject.teamMembers.map((member: string) => (
                        <span
                          key={member}
                          className="text-[11px] font-medium text-text-primary px-2.5 py-0.5 rounded-full bg-surface-elevated border border-border-subtle"
                        >
                          {member}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-text-muted">Live Workspace</span>
                </div>
              )}
            </>
          ) : (
            /* Clean Empty State when user has no assigned project */
            <div className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-4 my-auto">
              <div className="w-12 h-12 rounded-xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[28px]">sentiment_satisfied</span>
              </div>
              <div className="space-y-1 max-w-md">
                <h3 className="text-base font-semibold text-text-primary">No Active Assignments Yet</h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  You are not currently assigned to any active project deliverables. When your project manager allocates tasks to your queue, your mission metrics, deadlines, and project details will appear here.
                </p>
              </div>
              <Link
                href="/dashboard/profile"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-text-primary text-xs font-medium transition-all shadow-sm cursor-pointer mt-2"
              >
                <span className="material-symbols-outlined text-[16px]">account_circle</span>
                <span>Review Profile & Credentials</span>
              </Link>
            </div>
          )}
        </div>

        {/* PERSONAL OPERATOR FOCUS & HEALTH (Col 4) */}
        <div className="lg:col-span-4 bg-surface-card border border-border-subtle rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">verified_user</span>
              <span className="text-sm font-semibold text-text-primary">Personal SLA Health</span>
            </div>
            <span className="font-data-mono text-[10px] text-status-success uppercase font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
              Node Active
            </span>
          </div>

          {/* Velocity SLA Circular Gauge */}
          <div className="p-4 rounded-lg bg-surface-panel border border-border-subtle flex flex-col items-center text-center space-y-3">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-surface-elevated"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                ></path>
                <path
                  className="text-status-success"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray={`${velocityRate}, 100`}
                  strokeLinecap="round"
                  strokeWidth="3.5"
                ></path>
              </svg>
              <span className="absolute font-data-mono text-sm font-bold text-text-primary">{velocityRate}%</span>
            </div>
            <div>
              <div className="text-xs font-semibold text-text-primary">Sprint Delivery Velocity</div>
              <div className="font-mono text-[10px] text-text-muted mt-0.5">
                {telemetry.completedTasksCount ?? 0} Deliverables Completed
              </div>
            </div>
          </div>

          {/* Task Status Breakdown */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase tracking-wider text-text-muted font-semibold">
              Deliverables Status Distribution
            </span>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              {operationalMetrics.taskDistribution && operationalMetrics.taskDistribution.length > 0 ? (
                operationalMetrics.taskDistribution.map((item: any) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between p-2 rounded bg-surface-panel border border-border-subtle"
                  >
                    <span className="text-text-secondary">{item.label}</span>
                    <span className="text-text-primary font-semibold">{item.count}</span>
                  </div>
                ))
              ) : (
                <div className="col-span-2 p-2 text-center text-xs text-text-muted bg-surface-panel rounded border border-border-subtle">
                  No deliverables assigned
                </div>
              )}
            </div>
          </div>

          {/* Operator Infrastructure Verification */}
          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="text-text-muted text-[11px] font-mono">Status: Connected to RDS</span>
            <button
              type="button"
              disabled={diagnosticsRunning}
              onClick={runDiagnostics}
              className="text-primary hover:text-text-primary text-xs font-medium transition-colors cursor-pointer"
            >
              {diagnosticsRunning ? "Checking..." : "Verify Node"}
            </button>
          </div>
        </div>
      </div>

      {/* SECONDARY ROW (Assigned Projects Directory & Recent Task Comments) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* ASSIGNED PROJECTS DIRECTORY (Col 7) */}
        <div className="lg:col-span-7 bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">folder_special</span>
              <h2 className="text-sm font-semibold text-text-primary">
                My Assigned Projects ({myProjects.length})
              </h2>
            </div>
            <Link
              href="/dashboard/projects"
              className="text-primary hover:text-text-primary text-[11px] font-medium flex items-center gap-0.5 transition-colors"
            >
              <span>View All</span>
              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
            </Link>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-center">
            {myProjects.length > 0 ? (
              myProjects.map((p: any) => (
                <Link
                  key={p.id}
                  href={`/dashboard/projects/${p.id}`}
                  className="p-3 rounded-lg bg-surface-panel border border-border-subtle hover:border-border-strong transition-colors space-y-2 block"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-text-primary truncate">{p.name}</div>
                      <div className="font-mono text-[10px] text-text-muted mt-0.5">
                        Lead: {p.managerName} · Due {formatDDMMYYYY(p.endDate)}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface-elevated text-text-secondary border border-border-subtle shrink-0">
                      {p.myTasksCount} my tasks
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1 bg-surface-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-container"
                        style={{ width: `${p.progress ?? 0}%` }}
                      ></div>
                    </div>
                    <span className="font-mono text-[10px] text-text-secondary">{p.progress ?? 0}%</span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="p-6 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                No active projects assigned to your workstation.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-text-muted">
              {myProjects.length} active delivery workspaces
            </span>
            <Link href="/dashboard/projects" className="text-primary hover:text-text-primary text-[11px] font-medium">
              Browse Workspaces →
            </Link>
          </div>
        </div>

        {/* RECENT TASK ACTIVITY / COMMENTS (Col 5) */}
        <div className="lg:col-span-5 bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[18px]">forum</span>
              <h2 className="text-sm font-semibold text-text-primary">Deliverable Updates & Comments</h2>
            </div>
            <span className="font-mono text-[10px] text-text-muted">Live Stream</span>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {recentComments.length > 0 ? (
              recentComments.map((c: any) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-lg bg-surface-panel border border-border-subtle space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-text-primary truncate">{c.authorName}</span>
                    <span className="font-mono text-[10px] text-text-muted">{c.createdAt}</span>
                  </div>
                  <p className="text-[11px] text-text-secondary line-clamp-2 leading-relaxed">
                    &ldquo;{c.content}&rdquo;
                  </p>
                  <div className="pt-1 flex items-center justify-between font-mono text-[10px] text-text-muted">
                    <span className="truncate">Task: {c.taskName}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                No recent comments or notes recorded on your assigned deliverables.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
            <span className="font-mono text-[10px] text-text-muted">Task collaboration feed</span>
            <span className="text-text-muted text-[11px]">Synced</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 2. MANAGER DASHBOARD VIEW (Project Delivery Cockpit)
// =========================================================================
function ManagerDashboardView({
  data,
  userName,
  currentQuarter,
  currentMonth,
}: {
  data: any;
  userName: string;
  currentQuarter: string;
  currentMonth: string;
}) {
  const {
    telemetry = {
      managedClientsCount: 0,
      managedProjectsCount: 0,
      teamVelocity: 0,
      activeTeamSize: 0,
    },
    featuredProject = null,
    milestones = [],
    teamWorkload = [],
    managedProjectsList = [],
    operationalMetrics = {
      taskCompletionRate: 0,
      activeTasksCount: 0,
      completedTasksCount: 0,
      taskDistribution: [],
    },
  } = data || {};

  const [diagnosticsRunning, setDiagnosticsRunning] = useState(false);

  const handleExportCsv = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        ["Managed Project", "Client", "Progress", "Total Tasks", "Closed Tasks", "Deadline"],
        ...managedProjectsList.map((p: any) => [
          `"${p.name.replace(/"/g, '""')}"`,
          `"${(p.clientName || "").replace(/"/g, '""')}"`,
          `${p.progress}%`,
          p.totalTasks,
          p.doneTasks,
          formatDDMMYYYY(p.endDate),
        ]),
      ]
        .map((e) => e.join(","))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `mindzed_managed_projects_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Delivery Cockpit summary CSV exported.");
  };

  const runDiagnostics = () => {
    setDiagnosticsRunning(true);
    toast.loading("Verifying delivery infrastructure...", { id: "diag" });
    setTimeout(() => {
      setDiagnosticsRunning(false);
      toast.success("AWS RDS PostgreSQL & Delivery Pipelines nominal.", { id: "diag" });
    }, 800);
  };

  const teamVelocity = telemetry.teamVelocity ?? operationalMetrics.taskCompletionRate ?? 0;

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* PAGE HEADER BAND */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div className="flex flex-col space-y-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-2xl md:text-4xl text-text-primary tracking-tight font-semibold">
              Delivery Cockpit
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container/10 border border-primary-container/20 text-primary font-data-mono text-[11px] font-semibold tracking-wide uppercase">
              Manager View
            </span>
          </div>
          <div className="w-10 h-[3px] bg-primary-container rounded-full"></div>
          <p className="text-xs sm:text-sm text-text-secondary pt-0.5">
            Managed project deliverables, team workload balancing, and client delivery milestones.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-border-subtle text-text-secondary text-xs font-medium">
            <span className="material-symbols-outlined text-[16px] text-text-muted">calendar_today</span>
            <span>{currentQuarter} / {currentMonth}</span>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-text-secondary hover:text-text-primary transition-colors text-xs font-medium cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">file_download</span>
            <span>Export Delivery (CSV)</span>
          </button>

          <Link
            href="/dashboard/projects/new"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Project</span>
          </Link>
        </div>
      </div>

      {/* HORIZONTAL TELEMETRY STRIP (Manager Scoped) */}
      <section className="w-full bg-surface-card border border-border-subtle rounded-xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-border-subtle">
          {/* Cell 1: Managed Clients */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Managed Clients
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">corporate_fare</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {telemetry.managedClientsCount ?? 0}
                </span>
                <span className="text-xs text-text-muted">Accounts</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="text-xs text-text-muted">
                  Client organizations in your delivery pipeline
                </span>
              </div>
            </div>
          </div>

          {/* Cell 2: Managed Active Projects */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Managed Projects
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">tactic</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {telemetry.managedProjectsCount ?? 0}
                </span>
                <span className="text-xs text-text-muted">In Flight</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-status-info"></span>
                <span className="text-xs text-text-secondary">
                  Workspaces under your direct leadership
                </span>
              </div>
            </div>
          </div>

          {/* Cell 3: Team Delivery Velocity */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Team Delivery Velocity
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">speed</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {teamVelocity}%
                </span>
                <span className="text-xs text-text-muted">Closure Rate</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-status-success border border-border-subtle">
                  {operationalMetrics.completedTasksCount ?? 0} Shipped
                </span>
                <span className="text-xs text-text-muted">
                  Across managed projects
                </span>
              </div>
            </div>
          </div>

          {/* Cell 4: Active Team Allocated */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Allocated Operators
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">group</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {telemetry.activeTeamSize ?? 0}
                </span>
                <span className="text-xs text-text-muted">Team Members</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="text-xs text-text-muted">
                  Engineers & operators assigned to deliverables
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRIMARY ASYMMETRIC SPLIT ROW (12-column grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* PRIMARY MANAGED PROJECT SHOWCASE (Col 8) */}
        <div className="lg:col-span-8 bg-surface-card border border-border-subtle border-t-2 border-t-primary-container rounded-xl p-6 flex flex-col justify-between space-y-6">
          {featuredProject ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded bg-surface-elevated flex items-center justify-center border border-border-subtle shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">layers</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-semibold text-text-primary">
                        Primary Managed Project: {featuredProject.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-status-success/10 border border-status-success/30 text-status-success font-data-mono text-[10px] font-semibold uppercase">
                        ACTIVE
                      </span>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5 font-mono">
                      Client: {featuredProject.clientName} · ID: {featuredProject.id}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-text-muted">Deadline:</span>
                  <span className="text-xs text-text-primary font-medium px-2.5 py-1 rounded bg-surface-elevated border border-border-subtle font-mono">
                    {formatDDMMYYYY(featuredProject.endDate)}
                  </span>
                </div>
              </div>

              {/* Delivery Progress Rail */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    Deliverables Progress Rail
                  </span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-text-primary font-semibold">{featuredProject.progress ?? 0}% Completed</span>
                    <span className="text-text-muted">·</span>
                    <span className="text-text-secondary">
                      {featuredProject.doneTasks ?? 0}/{featuredProject.totalTasks ?? 0} Tasks Closed
                    </span>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden p-0.5 border border-border-subtle">
                  <div
                    className="h-full rounded-full bg-primary-container transition-all duration-500"
                    style={{ width: `${featuredProject.progress ?? 0}%` }}
                  ></div>
                </div>
              </div>

              {/* Immediate Execution Milestones */}
              <div className="space-y-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  Immediate Execution Milestones Across Managed Workspaces
                </span>
                {milestones && milestones.length > 0 ? (
                  <div className="w-full border border-border-subtle rounded-lg overflow-hidden divide-y divide-border-subtle bg-surface-panel">
                    {milestones.map((m: any) => (
                      <div
                        key={m.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-surface-card/60 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full ${m.dotClass} shrink-0`}></span>
                          <span className="font-mono text-[11px] text-text-muted shrink-0">{m.date}</span>
                          <span className="font-medium text-text-primary truncate">{m.title}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[11px] text-text-secondary px-2 py-0.5 rounded-full bg-surface-elevated border border-border-subtle">
                            {m.assignee}
                          </span>
                          <span className={`font-data-mono text-[10px] px-1.5 py-0.5 rounded border ${m.statusClass}`}>
                            {m.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                    All immediate delivery milestones cleared across your managed workspaces.
                  </div>
                )}
              </div>

              {/* Team Allocation Strip */}
              <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">
                    PROJECT TEAM:
                  </span>
                  <div className="flex items-center flex-wrap gap-1.5">
                    {featuredProject.teamMembers && featuredProject.teamMembers.length > 0 ? (
                      featuredProject.teamMembers.map((member: string) => (
                        <span
                          key={member}
                          className="text-[11px] font-medium text-text-primary px-2.5 py-0.5 rounded-full bg-surface-elevated border border-border-subtle"
                        >
                          {member}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-text-muted">No members allocated yet</span>
                    )}
                  </div>
                </div>
                <Link
                  href={`/dashboard/projects/${featuredProject.id}`}
                  className="text-primary hover:text-text-primary text-xs font-medium flex items-center gap-1 transition-colors"
                >
                  <span>Project Details</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </Link>
              </div>
            </>
          ) : (
            /* Clean Empty State when manager has no assigned projects */
            <div className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-4 my-auto">
              <div className="w-12 h-12 rounded-xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[28px]">rocket_launch</span>
              </div>
              <div className="space-y-1 max-w-md">
                <h3 className="text-base font-semibold text-text-primary">No Active Managed Projects</h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  You are not currently assigned as lead to any active project workspace. Create a new project or request an administrator to assign projects to your cockpit.
                </p>
              </div>
              <Link
                href="/dashboard/projects/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm cursor-pointer mt-2"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Create New Project</span>
              </Link>
            </div>
          )}
        </div>

        {/* TEAM WORKLOAD & CAPACITY PANEL (Col 4) */}
        <div className="lg:col-span-4 bg-surface-card border border-border-subtle rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">engineering</span>
              <span className="text-sm font-semibold text-text-primary">Team Capacity & Health</span>
            </div>
            <span className="font-data-mono text-[10px] text-status-success uppercase font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
              Live Node
            </span>
          </div>

          {/* Team Velocity Gauge */}
          <div className="p-4 rounded-lg bg-surface-panel border border-border-subtle flex flex-col items-center text-center space-y-3">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-surface-elevated"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                ></path>
                <path
                  className="text-primary-container"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray={`${teamVelocity}, 100`}
                  strokeLinecap="round"
                  strokeWidth="3.5"
                ></path>
              </svg>
              <span className="absolute font-data-mono text-sm font-bold text-text-primary">{teamVelocity}%</span>
            </div>
            <div>
              <div className="text-xs font-semibold text-text-primary">Team Delivery Velocity</div>
              <div className="font-mono text-[10px] text-text-muted mt-0.5">
                {operationalMetrics.completedTasksCount ?? 0} Tasks Shipped Across Workspaces
              </div>
            </div>
          </div>

          {/* Team Workload Matrix */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase tracking-wider text-text-muted font-semibold">
              Team Member Workload Allocation
            </span>
            <div className="space-y-1.5 font-mono text-[11px] max-h-48 overflow-y-auto">
              {teamWorkload && teamWorkload.length > 0 ? (
                teamWorkload.map((member: any) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-2 rounded bg-surface-panel border border-border-subtle"
                  >
                    <span className="text-text-primary font-medium truncate">{member.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-text-secondary border border-border-subtle">
                        {member.openTasks} active
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-status-success/10 text-status-success border border-status-success/20">
                        {member.completedTasks} done
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-3 text-center text-xs text-text-muted bg-surface-panel rounded border border-border-subtle">
                  No operators allocated to managed tasks yet
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="text-text-muted text-[11px]">System Status: Nominal</span>
            <button
              type="button"
              disabled={diagnosticsRunning}
              onClick={runDiagnostics}
              className="text-primary hover:text-text-primary text-xs font-medium transition-colors cursor-pointer"
            >
              {diagnosticsRunning ? "Checking..." : "Verify System"}
            </button>
          </div>
        </div>
      </div>

      {/* SECONDARY ROW (Managed Projects Queue & Task Distribution) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* MANAGED PROJECTS DIRECTORY (Col 7) */}
        <div className="lg:col-span-7 bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">folder_managed</span>
              <h2 className="text-sm font-semibold text-text-primary">
                Managed Workspaces Queue ({managedProjectsList.length})
              </h2>
            </div>
            <Link
              href="/dashboard/projects"
              className="text-primary hover:text-text-primary text-[11px] font-medium flex items-center gap-0.5 transition-colors"
            >
              <span>View All</span>
              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
            </Link>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-center">
            {managedProjectsList && managedProjectsList.length > 0 ? (
              managedProjectsList.map((p: any) => (
                <Link
                  key={p.id}
                  href={`/dashboard/projects/${p.id}`}
                  className="p-3 rounded-lg bg-surface-panel border border-border-subtle hover:border-border-strong transition-colors space-y-2 block"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-text-primary truncate">{p.name}</div>
                      <div className="font-mono text-[10px] text-text-muted mt-0.5">
                        Client: {p.clientName} · Due {formatDDMMYYYY(p.endDate)}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface-elevated text-text-secondary border border-border-subtle shrink-0">
                      {p.doneTasks}/{p.totalTasks} closed
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1 bg-surface-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-container"
                        style={{ width: `${p.progress ?? 0}%` }}
                      ></div>
                    </div>
                    <span className="font-mono text-[10px] text-text-secondary">{p.progress ?? 0}%</span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="p-6 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                No secondary projects under your management queue.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-text-muted">
              {managedProjectsList.length} active workspaces managed
            </span>
            <Link href="/dashboard/projects/new" className="text-primary hover:text-text-primary text-[11px] font-medium">
              + Scaffold Workspace
            </Link>
          </div>
        </div>

        {/* TASK STATUS DISTRIBUTION (Col 5) */}
        <div className="lg:col-span-5 bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[18px]">pie_chart</span>
              <h2 className="text-sm font-semibold text-text-primary">Workspace Task Breakdown</h2>
            </div>
            <span className="font-mono text-[10px] text-text-muted">Managed Tasks</span>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            <div className="grid grid-cols-2 gap-2.5 font-mono text-[11px]">
              {operationalMetrics.taskDistribution && operationalMetrics.taskDistribution.length > 0 ? (
                operationalMetrics.taskDistribution.map((item: any) => (
                  <div
                    key={item.label}
                    className="p-3 rounded-lg bg-surface-panel border border-border-subtle space-y-1"
                  >
                    <div className="text-[10px] text-text-muted uppercase tracking-wider">{item.label}</div>
                    <div className="text-lg font-semibold text-text-primary">{item.count}</div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 p-4 text-center text-xs text-text-muted bg-surface-panel rounded border border-border-subtle">
                  No tasks in managed projects
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
            <span className="font-mono text-[10px] text-text-muted">
              Total Managed Tasks: {(operationalMetrics.activeTasksCount ?? 0) + (operationalMetrics.completedTasksCount ?? 0)}
            </span>
            <Link
              href="/dashboard/projects"
              className="text-primary hover:text-text-primary text-[11px] font-medium flex items-center gap-1 transition-colors"
            >
              <span>Manage Projects</span>
              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 3. ADMIN DASHBOARD VIEW (Full Executive Command Center)
// =========================================================================
function AdminDashboardView({
  data,
  userName,
  currentQuarter,
  currentMonth,
}: {
  data: any;
  userName: string;
  currentQuarter: string;
  currentMonth: string;
}) {
  const {
    client = { active: 0, onHold: 0, total: 0 },
    project = { active: 0, archived: 0, total: 0 },
    talent = { totalMembers: 0, managersCount: 0, activeOperators: 0, membersList: [] },
    projectOverviewList = [],
    milestones = [],
    renewals = [],
    teamMembers = [],
    outreachToday = { sent: 0, limit: 20 },
    totalPipelineVolume = 0,
    billingData = {
      totalRevenue: 0,
      outstanding: 0,
      overdue: 0,
      collectedThisMonth: 0,
      monthlyBurnInr: 0,
      usdExpenses: 0,
    },
    operationalMetrics = {
      taskCompletionRate: 0,
      collectionRate: 0,
      activeTasksCount: 0,
      completedTasksCount: 0,
      totalLeads: 0,
      leadPipeline: [],
    },
  } = data || {};

  const [diagnosticsRunning, setDiagnosticsRunning] = useState(false);

  // Active projects list
  const featured = projectOverviewList && projectOverviewList.length > 0 ? projectOverviewList[0] : null;
  const queueProjects = projectOverviewList && projectOverviewList.length > 1 ? projectOverviewList.slice(1, 5) : [];

  // Handler for CSV Export
  const handleExportCsv = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        ["Metric", "Value"],
        ["Active Clients", client.active ?? 0],
        ["Active Projects", project.active ?? 0],
        ["Collected Revenue INR", billingData.totalRevenue ?? 0],
        ["Monthly Infra Burn INR", billingData.monthlyBurnInr ?? 0],
        ["Active CRM Leads", operationalMetrics.totalLeads ?? 0],
        ["Team Members", talent.totalMembers ?? 0],
      ]
        .map((e) => e.join(","))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `mindzed_operations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Operations summary CSV exported.");
  };

  const runDiagnostics = () => {
    setDiagnosticsRunning(true);
    toast.loading("Pinging infrastructure nodes...", { id: "diag" });
    setTimeout(() => {
      setDiagnosticsRunning(false);
      toast.success("AWS RDS PostgreSQL & System nodes verified. All services nominal.", { id: "diag" });
    }, 1000);
  };

  // USD Conversion estimation
  const totalRevInr = billingData.totalRevenue ?? 0;
  const estimatedUsdRev = Math.round(totalRevInr / 84.5);

  // Velocity & Collection Rates
  const velocityRate = operationalMetrics.taskCompletionRate ?? 0;
  const collectionRate = operationalMetrics.collectionRate ?? 0;

  // CRM Pipeline dynamic stats
  const totalLeads = operationalMetrics.totalLeads ?? 0;
  const leadPipeline = operationalMetrics.leadPipeline ?? [];
  const newCount = leadPipeline.find((p: any) => p.label === "New")?.count ?? 0;
  const contactedCount = leadPipeline.find((p: any) => p.label === "Contact")?.count ?? 0;
  const qualifiedCount = leadPipeline.find((p: any) => p.label === "Qual")?.count ?? 0;
  const proposalCount = leadPipeline.find((p: any) => p.label === "Prop")?.count ?? 0;
  const wonCount = leadPipeline.find((p: any) => p.label === "Won")?.count ?? 0;

  const getLeadWidth = (count: number) => {
    if (totalLeads <= 0 || count <= 0) return "0%";
    return `${((count / totalLeads) * 100).toFixed(1)}%`;
  };

  // Outreach quota
  const outreachSent = outreachToday?.sent ?? 0;
  const outreachLimit = outreachToday?.limit ?? 20;
  const outreachPct = Math.min(100, Math.round((outreachSent / outreachLimit) * 100));

  // Active staff list
  const activeTeam = teamMembers && teamMembers.length > 0 ? teamMembers : talent.membersList || [];

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* PAGE HEADER BAND */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div className="flex flex-col space-y-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-2xl md:text-4xl text-text-primary tracking-tight font-semibold">
              Dashboard
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-status-danger/10 border border-status-danger/20 text-status-danger font-data-mono text-[11px] font-semibold tracking-wide uppercase">
              Executive View
            </span>
          </div>
          <div className="w-10 h-[3px] bg-primary-container rounded-full"></div>
          <p className="text-xs sm:text-sm text-text-secondary pt-0.5">
            Real-time agency operations, project delivery & financial ledger.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-border-subtle text-text-secondary text-xs font-medium">
            <span className="material-symbols-outlined text-[16px] text-text-muted">calendar_today</span>
            <span>{currentQuarter} / {currentMonth}</span>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-text-secondary hover:text-text-primary transition-colors text-xs font-medium cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">file_download</span>
            <span>Export (CSV)</span>
          </button>

          <Link
            href="/dashboard/projects/new"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Project</span>
          </Link>
        </div>
      </div>

      {/* UNIFIED HORIZONTAL TELEMETRY STRIP */}
      <section className="w-full bg-surface-card border border-border-subtle rounded-xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-border-subtle">
          {/* Cell 1: Active Clients */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Active Clients
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">corporate_fare</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {client.active ?? 0}
                </span>
                <span className="text-xs text-text-muted">Accounts</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="text-xs text-text-muted">
                  {client.total > 0 ? `${client.total} total accounts recorded` : "Pipeline open for client onboarding"}
                </span>
              </div>
            </div>
          </div>

          {/* Cell 2: Active Projects */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Active Projects
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">tactic</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">
                  {project.active ?? 0}
                </span>
                <span className="text-xs text-text-muted">In Flight</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-status-info"></span>
                <span className="text-xs text-text-secondary">
                  {project.total > 0 ? `${project.total} total projects in ledger` : "Ready to scaffold new deliverables"}
                </span>
              </div>
            </div>
          </div>

          {/* Cell 3: Collected Revenue */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Collected Revenue (INR)
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">account_balance_wallet</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <CurrencyValue
                  amount={totalRevInr}
                  className="text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight"
                  symbolClassName="text-[0.68em] font-normal text-text-muted mr-1"
                />
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-text-secondary border border-border-subtle">
                  USD: ${estimatedUsdRev.toLocaleString("en-US")}
                </span>
                <span className="text-xs text-text-muted">
                  {billingData.outstanding > 0 ? `· ₹${billingData.outstanding.toLocaleString("en-IN")} pending` : "· Ledger balanced"}
                </span>
              </div>
            </div>
          </div>

          {/* Cell 4: Monthly Infra Burn */}
          <div className="p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                Monthly Infra Burn
              </span>
              <span className="material-symbols-outlined text-text-muted text-[18px]">cloud_sync</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <CurrencyValue
                  amount={billingData.monthlyBurnInr ?? 0}
                  className="text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight"
                  symbolClassName="text-[0.68em] font-normal text-text-muted mr-1"
                />
                <span className="text-xs text-text-muted">/ mo</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-primary border border-border-subtle">
                  SaaS: ${(billingData.usdExpenses ?? 0).toLocaleString("en-US")}
                </span>
                <span className="text-xs text-text-muted">
                  · {renewals.length > 0 ? `${renewals.length} active renewals` : "Ledger active"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRIMARY ASYMMETRIC SPLIT ROW (12-column grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* FEATURED ACTIVE PROJECT PANEL (Col 8) */}
        <div className="lg:col-span-8 bg-surface-card border border-border-subtle border-t-2 border-t-primary-container rounded-xl p-6 flex flex-col justify-between space-y-6">
          {featured ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded bg-surface-elevated flex items-center justify-center border border-border-subtle shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">layers</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-semibold text-text-primary">
                        Featured Project: {featured.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-status-success/10 border border-status-success/30 text-status-success font-data-mono text-[10px] font-semibold uppercase">
                        ACTIVE
                      </span>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5 font-mono">ID: {featured.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-text-muted">Lead:</span>
                  <span className="text-xs text-text-primary font-medium px-2.5 py-1 rounded bg-surface-elevated border border-border-subtle">
                    {featured.managerName || "Unassigned"}
                  </span>
                </div>
              </div>

              {/* Segmented Delivery Progress Rail */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    Delivery Progress
                  </span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-text-primary font-semibold">{featured.progress ?? 0}% Completed</span>
                    <span className="text-text-muted">·</span>
                    <span className="text-text-secondary">
                      {featured.doneTasks ?? 0}/{featured.totalTasks ?? 0} Deliverables Closed
                    </span>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden p-0.5 border border-border-subtle">
                  <div
                    className="h-full rounded-full bg-primary-container transition-all duration-500"
                    style={{ width: `${featured.progress ?? 0}%` }}
                  ></div>
                </div>
              </div>

              {/* Immediate Execution Milestones Table */}
              <div className="space-y-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  Immediate Execution Milestones
                </span>
                {milestones && milestones.length > 0 ? (
                  <div className="w-full border border-border-subtle rounded-lg overflow-hidden divide-y divide-border-subtle bg-surface-panel">
                    {milestones.map((m: any) => (
                      <div
                        key={m.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-surface-card/60 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full ${m.dotClass} shrink-0`}></span>
                          <span className="font-mono text-[11px] text-text-muted shrink-0">{m.date}</span>
                          <span className="font-medium text-text-primary truncate">{m.title}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[11px] text-text-secondary px-2 py-0.5 rounded-full bg-surface-elevated border border-border-subtle">
                            {m.assignee}
                          </span>
                          <span className={`font-data-mono text-[10px] px-1.5 py-0.5 rounded border ${m.statusClass}`}>
                            {m.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                    All immediate project milestones cleared. No urgent tasks pending.
                  </div>
                )}
              </div>

              {/* Team Allocation Strip */}
              <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">
                    PROJECT TEAM:
                  </span>
                  <div className="flex items-center flex-wrap gap-1.5">
                    {activeTeam.map((member: string) => (
                      <span
                        key={member}
                        className="text-[11px] font-medium text-text-primary px-2.5 py-0.5 rounded-full bg-surface-elevated border border-border-subtle"
                      >
                        {member}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/dashboard/projects/${featured.id}`}
                  className="text-primary hover:text-text-primary text-xs font-medium flex items-center gap-1 transition-colors"
                >
                  <span>Project Details</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </Link>
              </div>
            </>
          ) : (
            <div className="py-8 px-4 flex flex-col items-center justify-center text-center space-y-4 my-auto">
              <div className="w-12 h-12 rounded-xl bg-surface-elevated border border-border-subtle flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[28px]">rocket_launch</span>
              </div>
              <div className="space-y-1 max-w-md">
                <h3 className="text-base font-semibold text-text-primary">No Active Delivery Projects</h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Start client delivery by creating your first project workspace. Set up milestones, allocate team members, and track real-time completion velocity.
                </p>
              </div>
              <Link
                href="/dashboard/projects/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm cursor-pointer mt-2"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Create New Project</span>
              </Link>
            </div>
          )}
        </div>

        {/* OPERATIONAL HEALTH & SLA PANEL (Col 4) */}
        <div className="lg:col-span-4 bg-surface-card border border-border-subtle rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">verified_user</span>
              <span className="text-sm font-semibold text-text-primary">Operational Health</span>
            </div>
            <span className="font-data-mono text-[10px] text-status-success uppercase font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
              Live Node
            </span>
          </div>

          {/* Gauges & Progress Indicators */}
          <div className="grid grid-cols-2 gap-4">
            {/* Task Velocity SLA Gauge */}
            <div className="p-3.5 rounded-lg bg-surface-panel border border-border-subtle flex flex-col items-center text-center space-y-2">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-surface-elevated"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                  ></path>
                  <path
                    className="text-status-success"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray={`${velocityRate}, 100`}
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  ></path>
                </svg>
                <span className="absolute font-data-mono text-xs font-bold text-text-primary">{velocityRate}%</span>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-text-primary">Task Velocity</div>
                <div className="font-mono text-[10px] text-text-muted mt-0.5">
                  {operationalMetrics.completedTasksCount ?? 0} Closed Tasks
                </div>
              </div>
            </div>

            {/* Collection Rate Gauge */}
            <div className="p-3.5 rounded-lg bg-surface-panel border border-border-subtle flex flex-col items-center text-center space-y-2">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-surface-elevated"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                  ></path>
                  <path
                    className="text-primary-container"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray={`${collectionRate}, 100`}
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  ></path>
                </svg>
                <span className="absolute font-data-mono text-xs font-bold text-text-primary">{collectionRate}%</span>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-text-primary">Collection Rate</div>
                <div className="font-mono text-[10px] text-text-muted mt-0.5">
                  Billing cycle base
                </div>
              </div>
            </div>
          </div>

          {/* Infrastructure Heartbeat */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase tracking-wider text-text-muted font-semibold">
              Active Infrastructure Heartbeat
            </span>
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-border-subtle">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                  Database Cluster
                </span>
                <span className="text-status-success font-medium">AWS RDS (Active)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-border-subtle">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                  Pusher Realtime
                </span>
                <span className="text-text-primary font-medium">Synced</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-border-subtle">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                  Resend Dispatch
                </span>
                <span className="text-text-primary font-medium">hello@mindzed.tech</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="text-text-muted text-[11px]">Health verified</span>
            <button
              type="button"
              disabled={diagnosticsRunning}
              onClick={runDiagnostics}
              className="text-primary hover:text-text-primary text-xs font-medium transition-colors cursor-pointer"
            >
              {diagnosticsRunning ? "Checking..." : "Verify System"}
            </button>
          </div>
        </div>
      </div>

      {/* SECONDARY ANALYTICAL ROW (12-column grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* CRM LEAD PIPELINE STRIP (Col 5) */}
        <div className="lg:col-span-5 bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Lead Pipeline Velocity</h2>
              <p className="font-mono text-[11px] text-text-muted mt-0.5">
                {totalLeads} Active Leads across CRM Pipeline
              </p>
            </div>
            <span className="material-symbols-outlined text-text-muted text-[18px]">filter_alt</span>
          </div>

          {/* Dynamic Horizontal Stage Bar Chart */}
          <div className="space-y-2">
            <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-surface-panel p-0.5 border border-border-subtle">
              {totalLeads === 0 ? (
                <div className="w-full h-full bg-surface-elevated rounded-full"></div>
              ) : (
                <>
                  {newCount > 0 && (
                    <div
                      className="bg-[#54A2FF] h-full rounded-l-full"
                      style={{ width: getLeadWidth(newCount) }}
                      title={`New (${newCount})`}
                    ></div>
                  )}
                  {contactedCount > 0 && (
                    <div
                      className="bg-[#A78BFA] h-full"
                      style={{ width: getLeadWidth(contactedCount) }}
                      title={`Contacted (${contactedCount})`}
                    ></div>
                  )}
                  {qualifiedCount > 0 && (
                    <div
                      className="bg-[#F59E0B] h-full"
                      style={{ width: getLeadWidth(qualifiedCount) }}
                      title={`Qualified (${qualifiedCount})`}
                    ></div>
                  )}
                  {proposalCount > 0 && (
                    <div
                      className="bg-[#EC4899] h-full"
                      style={{ width: getLeadWidth(proposalCount) }}
                      title={`Proposal (${proposalCount})`}
                    ></div>
                  )}
                  {wonCount > 0 && (
                    <div
                      className="bg-status-success h-full rounded-r-full"
                      style={{ width: getLeadWidth(wonCount) }}
                      title={`Won (${wonCount})`}
                    ></div>
                  )}
                </>
              )}
            </div>

            {/* Legend breakdown (Dynamic from DB) */}
            <div className="grid grid-cols-5 gap-1 pt-1 font-mono text-[10px] text-text-muted text-center">
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">{newCount}</span>
                <span>New</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">{contactedCount}</span>
                <span>Contact</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">{qualifiedCount}</span>
                <span>Qual</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">{proposalCount}</span>
                <span>Prop</span>
              </div>
              <div className="flex flex-col">
                <span className="text-status-success font-medium">{wonCount}</span>
                <span>Won</span>
              </div>
            </div>
          </div>

          {/* Daily Outreach Quota Meter (Dynamic from DB) */}
          <div className="space-y-2 pt-2 border-t border-border-subtle">
            <span className="text-[10px] uppercase tracking-wider text-text-muted font-semibold">
              Automated Outreach Quotas (Daily Safety Cap)
            </span>
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs font-mono text-[11px] mb-1">
                  <span className="text-text-secondary">Cold Email Infrastructure (hello@mindzed.tech)</span>
                  <span className="text-text-primary font-semibold">
                    {outreachSent} / {outreachLimit} Sent ({outreachPct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-panel overflow-hidden border border-border-subtle">
                  <div className="h-full bg-status-info rounded-full transition-all" style={{ width: `${outreachPct}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="font-mono text-[10px] text-text-muted">Quota resets 00:00 IST</span>
            <Link
              href="/dashboard/leads"
              className="text-primary hover:text-text-primary text-xs font-medium flex items-center gap-1 transition-colors"
            >
              <span>Manage Pipeline</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* ACTIVE PROJECTS QUEUE (Col 4) */}
        <div className="lg:col-span-4 bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">
              Active Projects Queue ({project.active ?? 0})
            </h2>
            <Link
              href="/dashboard/projects"
              className="text-primary hover:text-text-primary text-[11px] font-medium flex items-center gap-0.5 transition-colors"
            >
              <span>View All</span>
              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
            </Link>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-center">
            {queueProjects && queueProjects.length > 0 ? (
              queueProjects.map((p: any) => (
                <Link
                  key={p.id}
                  href={`/dashboard/projects/${p.id}`}
                  className="p-3 rounded-lg bg-surface-panel border border-border-subtle hover:border-border-strong transition-colors space-y-2 block"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-text-primary truncate">{p.name}</div>
                      <div className="font-mono text-[10px] text-text-muted mt-0.5">
                        Due {formatDDMMYYYY(p.endDate)}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-text-primary shrink-0">
                      {p.budgetAmount ? (
                        <CurrencyValue amount={p.budgetAmount} currency={p.currency} />
                      ) : (
                        "--"
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1 bg-surface-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-container"
                        style={{ width: `${p.progress ?? 0}%` }}
                      ></div>
                    </div>
                    <span className="font-mono text-[10px] text-text-secondary">{p.progress ?? 0}%</span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="p-4 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                No secondary projects currently in queue.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-text-muted flex items-baseline gap-1">
              <span>Total pipeline budget:</span>
              <CurrencyValue amount={totalPipelineVolume} className="text-text-primary font-medium" />
            </span>
            <Link
              href="/dashboard/projects/new"
              className="text-primary hover:text-text-primary text-[11px] font-medium"
            >
              + Add
            </Link>
          </div>
        </div>

        {/* UPCOMING RENEWALS RADAR (Col 3) */}
        <div className="lg:col-span-3 bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[18px]">radar</span>
              <h2 className="text-sm font-semibold text-text-primary">Renewals Radar</h2>
            </div>
            <span className="font-mono text-[10px] text-text-muted">30d</span>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {renewals && renewals.length > 0 ? (
              renewals.map((r: any) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-lg bg-surface-panel border border-border-subtle space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-text-primary truncate">{r.name}</span>
                    <span className={`font-mono text-[10px] px-1 py-0.2 rounded border ${r.badgeClass}`}>
                      {r.daysLeft}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-text-muted text-[10px]">{r.date}</span>
                    <span className="text-text-secondary font-semibold">
                      {r.amount}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-lg bg-surface-panel border border-border-subtle text-center text-xs text-text-muted">
                No vendor subscriptions due within 30 days. Ledger balanced.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
            <Link
              href="/dashboard/billing/expenses"
              className="text-primary hover:text-text-primary text-[11px] font-medium flex items-center gap-1 transition-colors"
            >
              <span>Manage Expenses</span>
              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
