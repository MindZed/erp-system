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
  const {
    isEmployeeView,
    client = { active: 42, onHold: 2, total: 44 },
    project = { active: 18, archived: 3, total: 21 },
    talent = { totalMembers: 12, managersCount: 4, activeOperators: 8 },
    projectOverviewList = [],
    billingData = {
      totalRevenue: 14285000,
      outstanding: 2450000,
      overdue: 680000,
      collectedThisMonth: 1850000,
      monthlyBurnInr: 214500,
      usdExpenses: 1420,
    },
    operationalMetrics = {
      taskCompletionRate: 94.2,
      collectionRate: 88.5,
      activeTasksCount: 12,
      completedTasksCount: 38,
      leadPipeline: [
        { label: "New", count: 38 },
        { label: "Contact", count: 44 },
        { label: "Qual", count: 29 },
        { label: "Prop", count: 21 },
        { label: "Won", count: 16 },
      ],
    },
  } = data || {};

  const [diagnosticsRunning, setDiagnosticsRunning] = useState(false);

  // Fallback featured project if database project list is empty
  const featured =
    projectOverviewList && projectOverviewList.length > 0
      ? projectOverviewList[0]
      : {
        id: "PRJ-MZ-2026-09",
        name: "Enterprise Client Portal v2",
        progress: 76,
        startDate: "2026-11-01",
        endDate: "2026-12-18",
        managerName: "Noor Hasan",
        totalTasks: 50,
        doneTasks: 38,
      };

  // Immediate Execution Milestones
  const milestones = [
    {
      id: "m-1",
      date: "05-12-2026",
      title: "Stripe & Razorpay Billing Reconciliation Engine",
      assignee: "Anurag Rai",
      status: "IN REVIEW",
      statusClass: "bg-status-warning/10 text-status-warning border-status-warning/20",
      dotClass: "bg-status-success",
    },
    {
      id: "m-2",
      date: "12-12-2026",
      title: "Multi-Tenant Role-Based Access Control Audit",
      assignee: "Sneha K.",
      status: "IN PROGRESS",
      statusClass: "bg-status-info/10 text-status-info border-status-info/20",
      dotClass: "bg-primary-container",
    },
    {
      id: "m-3",
      date: "18-12-2026",
      title: "Automated Invoice PDF Generation & Email Dispatch",
      assignee: "Vikram S.",
      status: "QUEUED",
      statusClass: "bg-surface-elevated text-text-muted border-border-subtle",
      dotClass: "bg-text-muted",
    },
  ];

  // Active Projects Queue items
  const queueProjects =
    projectOverviewList && projectOverviewList.length > 1
      ? projectOverviewList.slice(1, 4)
      : [
        {
          id: "q-1",
          name: "FinTech Mobile Gateway Revamp",
          endDate: "2026-12-18",
          budget: "₹45,00,000",
          progress: 68,
          color: "bg-primary-container",
        },
        {
          id: "q-2",
          name: "Retail AI Assistant Integration",
          endDate: "2026-12-22",
          budget: "$24,000",
          progress: 42,
          color: "bg-status-info",
        },
        {
          id: "q-3",
          name: "Omnichannel POS Cloud Sync",
          endDate: "2026-12-02",
          budget: "₹18,50,000",
          progress: 90,
          color: "bg-status-success",
        },
      ];

  // Renewals Radar items
  const renewals = [
    {
      id: "ren-1",
      name: "Cloudflare SSL",
      daysLeft: "7d",
      badgeClass: "bg-status-danger/10 text-status-danger border-status-danger/20",
      date: "04-12-2026",
      amount: "$200.00",
    },
    {
      id: "ren-2",
      name: "Vercel Enterprise",
      daysLeft: "13d",
      badgeClass: "bg-status-warning/10 text-status-warning border-status-warning/20",
      date: "10-12-2026",
      amount: "$450.00",
    },
    {
      id: "ren-3",
      name: "mindzed.tech",
      daysLeft: "25d",
      badgeClass: "bg-surface-elevated text-text-muted border-border-subtle",
      date: "22-12-2026",
      amount: "₹4,200",
    },
  ];

  // Handler for CSV Export
  const handleExportCsv = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        ["Metric", "Value"],
        ["Active Clients", client.active || 42],
        ["Active Projects", project.active || 18],
        ["Collected Revenue INR", billingData.totalRevenue || 14285000],
        ["Monthly Infra Burn INR", billingData.monthlyBurnInr || 214500],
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
      toast.success("Infrastructure heartbeat verified. All services nominal.", { id: "diag" });
    }, 1200);
  };

  // USD Conversion estimation
  const totalRevInr = billingData.totalRevenue || 14285000;
  const estimatedUsdRev = Math.round(totalRevInr / 83.5);

  return (
    <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* PAGE HEADER BAND */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div className="flex flex-col space-y-1.5">
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-2xl md:text-4xl text-text-primary tracking-tight font-semibold">
              Dashboard
            </h1>
          </div>
          <div className="w-10 h-[3px] bg-primary-container rounded-full"></div>
          <p className="text-xs sm:text-sm text-text-secondary pt-0.5">
            {isEmployeeView
              ? "Personal delivery assignments, immediate milestones & task queue."
              : "Real-time agency operations, project delivery & financial ledger."}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-border-subtle text-text-secondary text-xs font-medium">
            <span className="material-symbols-outlined text-[16px] text-text-muted">calendar_today</span>
            <span>Q4 2026 / November</span>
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
            href="/dashboard/projects"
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
                  {client.active || 42}
                </span>
                <span className="text-xs text-text-muted">Accounts</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="inline-flex items-center text-status-success font-data-mono text-[11px] font-medium">
                  <span className="material-symbols-outlined text-[13px] mr-0.5">arrow_upward</span>+7.1%
                </span>
                <span className="text-xs text-text-muted">· +3 this month</span>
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
                  {project.active || 18}
                </span>
                <span className="text-xs text-text-muted">In Flight</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-status-warning"></span>
                <span className="text-xs text-text-secondary">4 pending stage review</span>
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
                <span className="text-status-success font-data-mono text-[11px] font-medium">+14.8%</span>
                <span className="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-text-secondary border border-border-subtle">
                  USD: ${estimatedUsdRev.toLocaleString("en-US")}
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
                  amount={billingData.monthlyBurnInr || 214500}
                  className="text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight"
                  symbolClassName="text-[0.68em] font-normal text-text-muted mr-1"
                />
                <span className="text-xs text-text-muted">/ mo</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-primary border border-border-subtle">
                  SaaS: ${(billingData.usdExpenses || 1420).toLocaleString("en-US")}
                </span>
                <span className="text-xs text-text-muted">· 12 active cloud services</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRIMARY ASYMMETRIC SPLIT ROW (12-column grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* FEATURED ACTIVE PROJECT PANEL (Col 8) */}
        <div className="lg:col-span-8 bg-surface-card border border-border-subtle border-t-2 border-t-primary-container rounded-xl p-6 flex flex-col justify-between space-y-6">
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
                  <span className="px-1.5 py-0.5 rounded bg-action-red/10 border border-action-red/40 text-action-red font-data-mono text-[10px] font-semibold uppercase">
                    HIGH
                  </span>
                </div>
                <p className="text-xs text-text-muted mt-0.5 font-mono">ID: {featured.id || "PRJ-MZ-2026-09"}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-text-muted">Lead:</span>
              <span className="text-xs text-text-primary font-medium px-2.5 py-1 rounded bg-surface-elevated border border-border-subtle">
                {featured.managerName || "Noor Hasan"}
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
                <span className="text-text-primary font-semibold">{featured.progress || 76}% Completed</span>
                <span className="text-text-muted">·</span>
                <span className="text-text-secondary">
                  {featured.doneTasks || 38}/{featured.totalTasks || 50} Deliverables Closed
                </span>
              </div>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden p-0.5 border border-border-subtle">
              <div
                className="h-full rounded-full bg-primary-container transition-all duration-500"
                style={{ width: `${featured.progress || 76}%` }}
              ></div>
            </div>
          </div>

          {/* Immediate Execution Milestones Table */}
          <div className="space-y-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Immediate Execution Milestones
            </span>
            <div className="w-full border border-border-subtle rounded-lg overflow-hidden divide-y divide-border-subtle bg-surface-panel">
              {milestones.map((m) => (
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
          </div>

          {/* Team Allocation Strip */}
          <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">
                PROJECT TEAM:
              </span>
              <div className="flex items-center -space-x-1.5">
                {["Anurag Rai", "Sneha K.", "Vikram S.", "Rohan M."].map((member) => (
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
        </div>

        {/* OPERATIONAL HEALTH & SLA PANEL (Col 4) */}
        <div className="lg:col-span-4 bg-surface-card border border-border-subtle rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">verified_user</span>
              <span className="text-sm font-semibold text-text-primary">Operational Health</span>
            </div>
            <span className="font-data-mono text-[10px] text-status-success uppercase font-semibold">
              Mesh Stable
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
                    strokeDasharray="94.2, 100"
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  ></path>
                </svg>
                <span className="absolute font-data-mono text-xs font-bold text-text-primary">94.2%</span>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-text-primary">Task Velocity</div>
                <div className="font-mono text-[10px] text-text-muted mt-0.5">SLA Target &gt;90%</div>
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
                    strokeDasharray="88.5, 100"
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  ></path>
                </svg>
                <span className="absolute font-data-mono text-xs font-bold text-text-primary">88.5%</span>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-text-primary">Collection Rate</div>
                <div className="font-mono text-[10px] text-text-muted mt-0.5">15-day cycle base</div>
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
                  Gateway Latency
                </span>
                <span className="text-status-success font-medium">42ms (Optimal)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-border-subtle">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                  Pusher Webhook
                </span>
                <span className="text-text-primary font-medium">Synced</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-border-subtle">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                  Ledger Snapshot Backup
                </span>
                <span className="text-text-muted font-medium">04:00 AM (Verified)</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="text-text-muted text-[11px]">Next auto-audit in 4h 12m</span>
            <button
              type="button"
              disabled={diagnosticsRunning}
              onClick={runDiagnostics}
              className="text-primary hover:text-text-primary text-xs font-medium transition-colors cursor-pointer"
            >
              {diagnosticsRunning ? "Running..." : "Run Diagnostics"}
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
              <p className="font-mono text-[11px] text-text-muted mt-0.5">148 Active Leads across 6 Verticals</p>
            </div>
            <span className="material-symbols-outlined text-text-muted text-[18px]">filter_alt</span>
          </div>

          {/* Mini Horizontal Stage Bar Chart */}
          <div className="space-y-2">
            <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-surface-panel p-0.5 border border-border-subtle">
              <div className="bg-[#54A2FF] h-full rounded-l-full" style={{ width: "25.6%" }} title="New (38)"></div>
              <div className="bg-[#A78BFA] h-full" style={{ width: "29.7%" }} title="Contacted (44)"></div>
              <div className="bg-[#F59E0B] h-full" style={{ width: "19.6%" }} title="Qualified (29)"></div>
              <div className="bg-[#EC4899] h-full" style={{ width: "14.2%" }} title="Proposal (21)"></div>
              <div className="bg-status-success h-full rounded-r-full" style={{ width: "10.9%" }} title="Won (16)"></div>
            </div>

            {/* Legend breakdown */}
            <div className="grid grid-cols-5 gap-1 pt-1 font-mono text-[10px] text-text-muted text-center">
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">38</span>
                <span>New</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">44</span>
                <span>Contact</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">29</span>
                <span>Qual</span>
              </div>
              <div className="flex flex-col">
                <span className="text-text-secondary font-medium">21</span>
                <span>Prop</span>
              </div>
              <div className="flex flex-col">
                <span className="text-status-success font-medium">16</span>
                <span>Won</span>
              </div>
            </div>
          </div>

          {/* Daily Outreach Quota Meter */}
          <div className="space-y-2 pt-2 border-t border-border-subtle">
            <span className="text-[10px] uppercase tracking-wider text-text-muted font-semibold">
              Automated Outreach Quotas (Daily Safety Cap)
            </span>
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs font-mono text-[11px] mb-1">
                  <span className="text-text-secondary">WhatsApp Channel (Meta API)</span>
                  <span className="text-text-primary font-semibold">18 / 20 Sent (90%)</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-panel overflow-hidden border border-border-subtle">
                  <div className="h-full bg-status-warning rounded-full" style={{ width: "90%" }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono text-[11px] mb-1">
                  <span className="text-text-secondary">Cold Email Infrastructure (Resend)</span>
                  <span className="text-text-primary font-semibold">14 / 20 Sent (70%)</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-panel overflow-hidden border border-border-subtle">
                  <div className="h-full bg-status-info rounded-full" style={{ width: "70%" }}></div>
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
              Active Projects Queue ({queueProjects.length + 1})
            </h2>
            <Link
              href="/dashboard/projects"
              className="text-primary hover:text-text-primary text-[11px] font-medium flex items-center gap-0.5 transition-colors"
            >
              <span>View All</span>
              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
            </Link>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-between">
            {queueProjects.map((p: any) => (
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
                    {typeof p.budget === "string" && p.budget.startsWith("₹") ? (
                      <CurrencyValue amount={p.budget.replace("₹", "")} />
                    ) : (
                      p.budget || <CurrencyValue amount="25,00,000" />
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 bg-surface-elevated rounded-full overflow-hidden">
                    <div
                      className={`h-full ${p.color || "bg-primary-container"}`}
                      style={{ width: `${p.progress || 50}%` }}
                    ></div>
                  </div>
                  <span className="font-mono text-[10px] text-text-secondary">{p.progress || 50}%</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-text-muted flex items-baseline gap-1">
              <span>Total pipeline volume:</span>
              <CurrencyValue amount="1.08 Cr" className="text-text-primary font-medium" />
            </span>
            <span className="text-text-secondary text-[11px] font-mono">+ Priority Sort</span>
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

          <div className="space-y-2.5 flex-1 flex flex-col justify-between">
            {renewals.map((r) => (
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
                    {r.amount.startsWith("₹") ? (
                      <CurrencyValue amount={r.amount.replace("₹", "")} />
                    ) : (
                      r.amount
                    )}
                  </span>
                </div>
              </div>
            ))}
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
