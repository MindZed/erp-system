"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";

const springTransition = { duration: 0.25, ease: "easeOut" as const };

interface KPICardProps {
  title: string;
  value: number | string;
  subtext?: string;
  subvalue?: number | string;
  total?: number;
  color?: string;
  glowColor?: string;
  delay?: number;
  href?: string;
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtext,
  subvalue,
  total,
  color = "text-red-500",
  glowColor = "rgba(239,68,68,0.12)",
  href,
}) => {
  const cardBody = (
    <div
      className="group relative bg-[#131313]/95 border border-white/5 p-6 rounded-[2rem] flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-xl overflow-hidden h-full"
      style={{ boxShadow: `0 0 28px ${glowColor} inset` }}
    >
      <div className="flex justify-between items-start z-10 relative">
        <h3 className="text-white/40 text-[10px] uppercase font-black tracking-[0.2em]">{title}</h3>
        {total !== undefined && (
          <span className="text-white/30 text-[10px] font-bold">TOTAL {total}</span>
        )}
      </div>

      <p className={`text-4xl xl:text-5xl font-extrabold tracking-tighter mt-4 mb-2 z-10 relative ${color}`}>
        {typeof value === "number" ? value.toString().padStart(2, "0") : value}
      </p>

      <div className="mt-auto pt-4 border-t border-white/5 z-10 relative">
        {subtext && subvalue !== undefined && (
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-white/40 uppercase font-bold tracking-wider">{subtext}</span>
            <span className="text-white text-xs font-black font-mono">{subvalue}</span>
          </div>
        )}
      </div>
    </div>
  );

  return href ? <Link href={href} className="block h-full">{cardBody}</Link> : cardBody;
};

const CircularGauge = ({
  title,
  percent,
  subtitle,
  color = "#ef4444",
}: {
  title: string;
  percent: number;
  subtitle: string;
  delay?: number;
  color?: string;
}) => (
  <div className="flex flex-col items-center space-y-3 w-1/2 group">
    <div className="relative h-28 w-28 flex items-center justify-center">
      <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
        <motion.circle
          initial={{ strokeDasharray: "0, 300" }}
          animate={{ strokeDasharray: `${(Math.min(100, Math.max(0, percent)) / 100) * 283}, 300` }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex flex-col items-center justify-center">
        <span className="font-bold text-white text-xl tracking-tighter">{percent}%</span>
      </div>
    </div>
    <p className="text-[10px] uppercase font-black text-white/60 tracking-[0.2em]">{title}</p>
    <p className="text-[9px] text-white/30 uppercase font-bold tracking-wider">{subtitle}</p>
  </div>
);

const ProjectOverviewSection = ({ projects }: { projects: any[] }) => {
  const featured = projects && projects.length > 0 ? projects[0] : null;

  return (
    <div className="bg-[#131313]/95 border border-white/5 p-8 rounded-[2rem] flex flex-col h-full relative overflow-hidden transition-colors duration-200 hover:border-white/20">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-2">
            Priority Active Mission
          </h3>
          {featured ? (
            <Link href={`/dashboard/projects/${featured.id}`}>
              <h4 className="text-white text-2xl md:text-3xl font-black uppercase tracking-tighter drop-shadow-md hover:text-red-400 transition-colors">
                {featured.name}
              </h4>
            </Link>
          ) : (
            <h4 className="text-white/60 text-2xl font-black uppercase tracking-tighter">No Active Projects</h4>
          )}
          {featured?.managerName && (
            <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-1">
              Lead: <span className="text-white/80">{featured.managerName}</span>
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black uppercase text-white/40 tracking-widest mb-1">Deadline</p>
          <div className="flex items-center gap-2 text-emerald-400 justify-end">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            <span className="text-[10px] font-black uppercase tracking-wider">
              {featured?.timeStatus || "On Track"}
            </span>
          </div>
        </div>
      </div>

      <div className="mb-8">
        <div className="flex justify-between text-[10px] font-bold uppercase text-white/60 mb-2 tracking-widest">
          <span>Overall Completion</span>
          <span className="text-red-400">{featured?.progress ?? 0}%</span>
        </div>
        <div className="w-full bg-black/40 rounded-full h-3 overflow-hidden border border-white/5 shadow-inner">
          <div
            className="bg-gradient-to-r from-red-600 via-red-400 to-rose-400 h-full rounded-full transition-all duration-300"
            style={{ width: `${featured?.progress ?? 0}%` }}
          />
        </div>
      </div>

      <div className="flex-1 space-y-5">
        {featured?.taskBreakdown && featured.taskBreakdown.length > 0 ? (
          featured.taskBreakdown.map((bucket: any) => (
            <div key={bucket.label} className="flex items-center text-[10px] font-bold uppercase tracking-widest text-white/40 group">
              <span className="w-28 group-hover:text-white/80 transition-colors">{bucket.label}</span>
              <div className="flex-1 h-3 bg-black/30 rounded-full relative overflow-hidden border border-white/5 mx-3">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${bucket.color} opacity-85 transition-all duration-300`}
                  style={{ width: `${bucket.pct}%` }}
                />
              </div>
              <span className="w-12 text-right font-mono text-white/70">{bucket.count}</span>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-xs text-white/30 italic">
            Task breakdown populates once tasks are initialized under active projects.
          </div>
        )}
      </div>

      <div className="flex text-[9px] font-bold text-white/30 mt-6 justify-between uppercase tracking-widest border-t border-white/5 pt-4">
        <span>
          Start: {featured?.startDate ? new Date(featured.startDate).toLocaleDateString("en-GB") : "--"}
        </span>
        <span>
          Target: {featured?.endDate ? new Date(featured.endDate).toLocaleDateString("en-GB") : "TBD"}
        </span>
      </div>
    </div>
  );
};

export default function DashboardClient({ data }: { data: any }) {
  const { isEmployeeView, client, project, talent, projectOverviewList, billingData, operationalMetrics } = data;

  const getDeadlineInfo = (endDate: string | Date | null) => {
    if (!endDate) return { text: "No Date", isOver: false };
    const now = new Date();
    const end = new Date(endDate);
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { text: `${Math.abs(diffDays)}d over`, isOver: true };
    return { text: `${diffDays}d left`, isOver: false };
  };

  const chartItems =
    !isEmployeeView && operationalMetrics.leadPipeline?.some((x: any) => x.count > 0)
      ? operationalMetrics.leadPipeline
      : operationalMetrics.taskDistribution || [];
  const chartTitle =
    !isEmployeeView && operationalMetrics.leadPipeline?.some((x: any) => x.count > 0)
      ? "CRM Lead Pipeline Stages"
      : "Live Task State Distribution";
  const maxChartVal = Math.max(1, ...chartItems.map((i: any) => i.count || 0));

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black selection:bg-red-500/30">
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={springTransition}
            className="text-5xl md:text-6xl font-black uppercase tracking-tighter"
          >
            System <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Control</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2"
          >
            {isEmployeeView ? "Personal Assignment Overview" : "Live Enterprise Operations & Financials"}
          </motion.p>
        </div>

        {!isEmployeeView && (
          <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest">
            <Link href="/dashboard/billing/expenses" className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-all">
              Monthly Burn: ₹{(billingData.monthlyBurnInr || 0).toLocaleString("en-IN")} (${billingData.usdExpenses?.toFixed(0) || 0} USD)
            </Link>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* KPI SECTION */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
          {!isEmployeeView ? (
            <>
              <KPICard
                title="Clients"
                value={client.active}
                subtext="On Hold"
                subvalue={client.onHold}
                total={client.total}
                delay={0.05}
                href="/dashboard/clients"
              />
              <KPICard
                title="Projects"
                value={project.active}
                subtext="Archived"
                subvalue={project.archived ?? 0}
                total={project.total}
                delay={0.1}
                color="text-white"
                glowColor="rgba(255,255,255,0.05)"
                href="/dashboard/projects"
              />
              <KPICard
                title="Personnel"
                value={talent.totalMembers}
                subtext="Managers / Lead"
                subvalue={talent.managersCount}
                color="text-emerald-400"
                glowColor="rgba(52,211,153,0.1)"
                delay={0.15}
                href="/dashboard/admin/users"
              />
              <KPICard
                title="Collected (INR)"
                value={`₹${Math.round(billingData.totalRevenue).toLocaleString("en-IN")}`}
                subtext="Receivable"
                subvalue={`₹${Math.round(billingData.outstanding).toLocaleString("en-IN")}`}
                color="text-amber-400"
                glowColor="rgba(251,191,36,0.1)"
                delay={0.2}
                href="/dashboard/billing"
              />
            </>
          ) : (
            <>
              <KPICard
                title="My Projects"
                value={project.active}
                subtext="Active Scope"
                subvalue={project.total}
                delay={0.05}
                href="/dashboard/projects"
              />
              <KPICard
                title="Active Tasks"
                value={operationalMetrics.activeTasksCount}
                subtext="Completed"
                subvalue={operationalMetrics.completedTasksCount}
                color="text-emerald-400"
                glowColor="rgba(52,211,153,0.1)"
                delay={0.1}
                href="/dashboard/projects"
              />
            </>
          )}
        </div>

        {/* PROJECT OVERVIEW */}
        <div className="lg:col-span-8">
          <ProjectOverviewSection projects={projectOverviewList} />
        </div>

        {/* LIVE BAR CHART (CRM PIPELINE / TASK DISTRIBUTION) */}
        <div className="bg-[#131313]/95 border border-white/5 p-8 rounded-[2rem] lg:col-span-5 relative group transition-colors duration-200 hover:border-white/20">
          <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-10">{chartTitle}</h3>
          <div className="h-56 flex items-end justify-between px-2">
            {chartItems.map((item: any, i: number) => {
              const pct = Math.max(6, Math.round(((item.count || 0) / maxChartVal) * 100));
              return (
                <div key={`bar-${item.label || i}`} className="flex flex-col items-center h-full justify-end group/bar relative w-full px-1">
                  <div className="text-[10px] font-bold text-white mb-2 opacity-80 group-hover/bar:opacity-100 transition-opacity font-mono">
                    {item.count}
                  </div>
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full max-w-[40px] bg-white/5 border border-white/10 rounded-t-xl transition-all duration-200 group-hover/bar:bg-gradient-to-t group-hover/bar:from-red-600/80 group-hover/bar:to-rose-400/80 group-hover/bar:border-red-400/50 cursor-pointer relative overflow-hidden"
                  />
                  <span className="text-[9px] font-black uppercase text-white/30 mt-4 tracking-wider text-center">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ACTIVE QUEUE */}
        <div className="bg-[#131313]/95 border border-white/5 p-8 rounded-[2rem] lg:col-span-4 transition-colors duration-200 hover:border-white/20">
          <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-6">
            {isEmployeeView ? "My Task Queue" : "Active Mission Queue"}
          </h3>
          <div className="space-y-6">
            {projectOverviewList && projectOverviewList.length > 0 ? (
              projectOverviewList.slice(0, 5).map((p: any, index: number) => {
                const deadline = getDeadlineInfo(p.endDate);
                return (
                  <Link key={p.id || `live-proj-${index}`} href={`/dashboard/projects/${p.id}`} className="flex flex-col space-y-3 group cursor-pointer">
                    <div className="flex justify-between items-end">
                      <span className="text-sm font-bold truncate pr-4 text-white/80 group-hover:text-white transition-colors">{p.name}</span>
                      <span className={`text-[9px] font-black uppercase tracking-[0.1em] px-2 py-1 rounded-md bg-white/5 border ${deadline.isOver ? "text-red-400 border-red-500/20" : "text-emerald-400 border-emerald-500/20"}`}>
                        {deadline.text}
                      </span>
                    </div>
                    <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5">
                      <div
                        style={{ width: `${p.progress}%` }}
                        className="bg-white/20 h-full rounded-full group-hover:bg-red-500 transition-colors duration-200"
                      />
                    </div>
                  </Link>
                );
              })
            ) : (
              <p className="text-xs text-white/40 italic">No active queue items found.</p>
            )}
          </div>
        </div>

        {/* LIVE OPERATIONAL GAUGES */}
        <div className="bg-[#131313]/95 border border-white/5 p-8 rounded-[2rem] flex flex-col md:flex-row items-center justify-around lg:col-span-3 transition-colors duration-200 hover:border-white/20 gap-8">
          <CircularGauge
            title="Tasks Done"
            percent={operationalMetrics.taskCompletionRate}
            subtitle={`${operationalMetrics.completedTasksCount} Closed`}
            delay={0.4}
            color="#3b82f6"
          />
          <CircularGauge
            title={isEmployeeView ? "Active" : "Collection"}
            percent={isEmployeeView ? (100 - operationalMetrics.taskCompletionRate) : operationalMetrics.collectionRate}
            subtitle={isEmployeeView ? `${operationalMetrics.activeTasksCount} Open` : "Billed vs Paid"}
            delay={0.5}
            color="#10b981"
          />
        </div>
      </div>
    </div>
  );
}
