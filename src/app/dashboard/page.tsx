import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { fetchDashboardData } from "@/actions/dashboard.actions";
import type { DashboardData, ActionItem, ProjectListItem } from "@/actions/dashboard.actions";
import { BasilAdd } from "../components/Svgs/svgs";
import {
  WeeklyHoursChart,
  GaugeChart,
  ProjectTimelineChart,
} from "./components/DashboardCharts";

// ─── KPI STAT CARD ─────────────────────────────────────────

interface KPICardProps {
  title: string;
  value: number;
  statusLabel: string;
  statusColor?: string;
  footerLeft: string;
  footerLeftValue: number | string;
  footerRight: string;
  footerRightValue: number | string;
}

function KPICard({
  title,
  value,
  statusLabel,
  statusColor = "text-primaryRed",
  footerLeft,
  footerLeftValue,
  footerRight,
  footerRightValue,
}: KPICardProps) {
  return (
    <div className="dashboard-card group relative overflow-hidden">
      {/* Subtle glow on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primaryRed/0 to-primaryRed/0 group-hover:from-primaryRed/5 group-hover:to-transparent transition-all duration-500 rounded-xl" />

      <div className="relative z-10">
        <h3 className="text-zGrey-3 text-[10px] uppercase font-black tracking-[0.2em] mb-1">
          {title}
        </h3>
        <p className="text-[52px] font-black tracking-tighter leading-none text-white">
          {value.toString().padStart(2, "0")}
        </p>
        <p className={`text-xs font-bold mt-1 ${statusColor}`}>
          {statusLabel}
        </p>

        <div className="flex justify-between items-center mt-4 pt-3 border-t border-zGrey-2/50">
          <p className="text-[9px] text-primaryRed uppercase font-bold">
            {footerLeft}:{" "}
            <span className="text-white">{footerLeftValue}</span>
          </p>
          <p className="text-[9px] text-zGrey-3 uppercase font-bold">
            {footerRight}:{" "}
            <span className="text-white">{footerRightValue}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── PROJECT OVERVIEW PANEL ─────────────────────────────────

function ProjectOverviewPanel({
  data,
}: {
  data: DashboardData["projectOverview"];
}) {
  if (!data) {
    return (
      <div className="dashboard-card h-full flex items-center justify-center">
        <p className="text-zGrey-3 text-xs italic">No active projects</p>
      </div>
    );
  }

  return (
    <div className="dashboard-card h-full flex flex-col">
      {/* Header */}
      <h3 className="text-zGrey-3 text-[10px] uppercase font-black tracking-[0.2em] mb-4">
        Project Overview
      </h3>

      {/* Project Info */}
      <div className="border-b border-zGrey-2/50 pb-4 mb-4">
        <div className="flex justify-between items-start">
          <div>
            <h4 className="text-white text-xl font-black uppercase tracking-tight">
              {data.name}
            </h4>
            <p className="text-[10px] text-zGrey-3 font-medium mt-0.5">
              {data.companyName}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[9px] text-zGrey-3 uppercase font-bold">
              Tech Lead
            </p>
            <p className="text-[10px] text-white font-bold">{data.techLead}</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="flex items-center gap-3 mt-3">
          <div className="flex-1 bg-zBlack rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primaryRed to-red-400 transition-all duration-1000 rounded-full"
              style={{ width: `${data.progress}%` }}
            />
          </div>
          <span className="text-xs font-black text-primaryRed min-w-[36px] text-right">
            {data.progress}%
          </span>
          <span className="text-[10px] font-bold text-white">
            {data.deadline}
          </span>
        </div>
      </div>

      {/* Project Timeline label */}
      <p className="text-[9px] text-zGrey-3 uppercase font-black tracking-[0.15em] mb-2">
        Project Timeline:
      </p>

      {/* Timeline chart */}
      <div className="flex-1 min-h-[180px]">
        <ProjectTimelineChart phases={data.timeline} />
      </div>
    </div>
  );
}

// ─── ACTIONS REQUIRED PANEL ──────────────────────────────────

function ActionsRequiredPanel({ actions }: { actions: ActionItem[] }) {
  const formatDueDate = (dueDate: string | null) => {
    if (!dueDate) return "No Date";
    const now = new Date();
    const due = new Date(dueDate);
    const diffDays = Math.ceil(
      (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays < 0) return `${Math.abs(diffDays)}d over`;
    if (diffDays === 0) return "Today";
    if (diffDays <= 7) return `+${diffDays}d`;
    return due.toLocaleDateString("en-US", { day: "numeric", month: "short" });
  };

  return (
    <div className="dashboard-card h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-zGrey-3 text-[10px] uppercase font-black tracking-[0.2em]">
          Actions Required
        </h3>
        <button className="h-6 w-6 rounded-full bg-active/20 text-active flex items-center justify-center hover:bg-active/30 transition-colors">
          <BasilAdd className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 dashboard-scrollbar">
        {actions.length === 0 ? (
          <p className="text-xs text-zGrey-3 italic py-4 text-center">
            No pending actions
          </p>
        ) : (
          actions.map((action) => (
            <a
              key={action.id}
              href={action.link}
              className="flex items-start gap-3 group cursor-pointer py-2 hover:bg-zGrey-2/30 rounded-lg px-2 -mx-2 transition-colors"
            >
              {/* Checkbox */}
              <div
                className={`mt-0.5 h-4 w-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                  action.isCompleted
                    ? "bg-active border-active"
                    : "border-zGrey-3/50 group-hover:border-white"
                }`}
              >
                {action.isCompleted && (
                  <svg
                    className="h-2.5 w-2.5 text-white"
                    viewBox="0 0 12 12"
                    fill="none"
                  >
                    <path
                      d="M2 6L5 9L10 3"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-bold leading-tight group-hover:text-primaryRed transition-colors truncate">
                  {action.name}
                </p>
                <p className="text-[9px] text-zGrey-3 uppercase font-bold mt-0.5">
                  FROM {action.fromUser},{" "}
                  <span className="text-zGrey-3/70">{action.fromRole}</span>
                </p>
              </div>

              <span className="text-[9px] font-bold text-zGrey-3 whitespace-nowrap mt-0.5">
                {formatDueDate(action.dueDate)}
              </span>
            </a>
          ))
        )}
      </div>
    </div>
  );
}

// ─── PROJECTS LIST PANEL ─────────────────────────────────────

function ProjectsListPanel({ projects }: { projects: ProjectListItem[] }) {
  const getDeadlineInfo = (endDate: Date | null) => {
    if (!endDate) return { text: "No Date", isOver: false };
    const now = new Date();
    const end = new Date(endDate);
    const diffDays = Math.ceil(
      (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays < 0)
      return { text: `${Math.abs(diffDays)}d over`, isOver: true };
    return { text: `${diffDays}d remaining`, isOver: false };
  };

  return (
    <div className="dashboard-card h-full flex flex-col">
      <h3 className="text-zGrey-3 text-[10px] uppercase font-black tracking-[0.2em] mb-4">
        Projects List
      </h3>

      <div className="flex-1 space-y-3 overflow-y-auto dashboard-scrollbar">
        {projects.length === 0 ? (
          <p className="text-xs text-zGrey-3 italic text-center py-4">
            No active projects
          </p>
        ) : (
          projects.map((project) => {
            const deadline = getDeadlineInfo(project.endDate);
            return (
              <div key={project.id} className="space-y-1.5">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-xs font-bold text-white uppercase truncate">
                    {project.name}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-black text-white">
                      {project.progress}%
                    </span>
                    <span className="text-[9px] font-bold">
                      /{" "}
                      <span
                        className={
                          deadline.isOver ? "text-primaryRed" : "text-active"
                        }
                      >
                        {deadline.text}
                      </span>
                    </span>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-zBlack h-1 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${project.progress}%`,
                      background:
                        project.progress >= 80
                          ? "#0ACF83"
                          : project.progress >= 40
                            ? "#EAB308"
                            : "#b33030",
                    }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MAIN DASHBOARD PAGE
// ═══════════════════════════════════════════════════════════

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const data = await fetchDashboardData();

  return (
    <div className="p-4 lg:p-6 bg-zBlack min-h-screen text-white">
      {/* ═══ DASHBOARD GRID ═══ */}
      <div className="dashboard-grid">
        {/* ─── ROW 1: KPI Cards + Project Overview ─── */}

        {/* KPI Cards (4 in a 2×2 sub-grid on the left) */}
        <div className="grid grid-cols-2 gap-3 lg:gap-4 col-span-2 lg:col-span-4">
          <KPICard
            title="Client"
            value={data.client.active}
            statusLabel="Active"
            statusColor="text-primaryRed"
            footerLeft="On Hold"
            footerLeftValue={data.client.onHold}
            footerRight="Total Clients"
            footerRightValue={data.client.total}
          />
          <KPICard
            title="Project"
            value={data.project.active}
            statusLabel="Active"
            statusColor="text-primaryRed"
            footerLeft={`On Hold: ${data.project.onHold}`}
            footerLeftValue=""
            footerRight="Total Projects"
            footerRightValue={data.project.total}
          />
          <KPICard
            title="Talent"
            value={data.talent.totalMembers}
            statusLabel="Total"
            statusColor="text-active"
            footerLeft="Currently Working"
            footerLeftValue={data.talent.currentlyWorking}
            footerRight=""
            footerRightValue=""
          />
          <KPICard
            title="Work Hour"
            value={data.workHour.total}
            statusLabel="Hours/Per Year"
            statusColor="text-yellow-400"
            footerLeft=""
            footerLeftValue=""
            footerRight="Total Members"
            footerRightValue={data.workHour.totalMembers}
          />
        </div>

        {/* Project Overview (right side, spans 2 rows) */}
        <div className="col-span-2 lg:col-span-3 row-span-2">
          <ProjectOverviewPanel data={data.projectOverview} />
        </div>

        {/* ─── ROW 2: Weekly Hours + Actions Required ─── */}

        {/* Weekly Hours Chart */}
        <div className="dashboard-card col-span-2 lg:col-span-2">
          <h3 className="text-zGrey-3 text-[10px] uppercase font-black tracking-[0.2em] mb-2">
            Weekly Hours
          </h3>
          <p className="text-[9px] text-zGrey-3/60 uppercase font-bold mb-3">
            Hours
          </p>
          <div className="h-[200px]">
            <WeeklyHoursChart data={data.weeklyHours} />
          </div>
        </div>

        {/* Actions Required */}
        <div className="col-span-2 lg:col-span-2">
          <ActionsRequiredPanel actions={data.actionsRequired} />
        </div>

        {/* ─── ROW 3: Gauges + Projects List ─── */}

        {/* Contribution Gauge */}
        <div className="dashboard-card flex items-center justify-center">
          <GaugeChart
            percent={data.contributionPercentage}
            title="Contribution"
          />
        </div>

        {/* Sales Gauge */}
        <div className="dashboard-card flex items-center justify-center">
          <GaugeChart percent={data.salesPercentage} title="Sales" />
        </div>

        {/* Projects List */}
        <div className="col-span-2 lg:col-span-2 row-span-1">
          <ProjectsListPanel projects={data.projectsList} />
        </div>

        {/* Spacer for alignment */}
        <div className="hidden lg:block col-span-3" />
      </div>
    </div>
  );
}