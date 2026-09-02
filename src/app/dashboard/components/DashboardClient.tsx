"use client";

import React from "react";
import { motion } from "framer-motion";

// A fast, snappy transition for entrance animations
const springTransition = { type: "spring" as const, stiffness: 300, damping: 30 };

interface KPICardProps {
    title: string;
    value: number;
    subtext?: string;
    subvalue?: number;
    total?: number;
    color?: string;
    glowColor?: string;
    delay?: number;
}

const KPICard: React.FC<KPICardProps> = ({ title, value, subtext, subvalue, total, color = 'text-red-500', glowColor = 'rgba(239,68,68,0.2)', delay = 0 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springTransition, delay }}
            className="group relative bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem] flex flex-col transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-2xl overflow-hidden"
            style={{ boxShadow: `0 0 40px ${glowColor} inset` }}
        >
            {/* Ambient Background Glow */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/5 blur-3xl rounded-full pointer-events-none transition-opacity opacity-50 group-hover:opacity-100"></div>

            <div className="flex justify-between items-start z-10 relative">
                <h3 className="text-white/40 text-[10px] uppercase font-black tracking-[0.2em]">{title}</h3>
                {total !== undefined && (
                    <span className="text-white/30 text-[10px] font-bold">MAX {total}</span>
                )}
            </div>
            
            <p className={`text-6xl font-extrabold tracking-tighter mt-4 mb-2 z-10 relative drop-shadow-md ${color}`}>
                {value !== undefined ? value.toString().padStart(2, '0') : "00"}
            </p>
            
            <div className="mt-auto pt-4 border-t border-white/5 z-10 relative">
                {(subtext && subvalue !== undefined) && (
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] text-white/40 uppercase font-bold tracking-wider">{subtext}</span>
                        <span className="text-white text-xs font-black">{subvalue}</span>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

const MockCircularChart = ({ title, percent, delay = 0, color = "#ef4444" }: { title: string, percent: number, delay?: number, color?: string }) => (
    <motion.div 
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...springTransition, delay }}
        className="flex flex-col items-center space-y-4 w-1/2 group"
    >
        <div className="relative h-28 w-28 flex items-center justify-center">
            {/* Background Track */}
            <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                <motion.circle 
                    initial={{ strokeDasharray: "0, 300" }}
                    animate={{ strokeDasharray: `${(percent / 100) * 283}, 300` }}
                    transition={{ duration: 1.5, delay: delay + 0.2, ease: "easeOut" }}
                    cx="50" cy="50" r="45" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 10px ${color})` }}
                />
            </svg>
            <div className="flex flex-col items-center justify-center">
                <span className="font-bold text-white text-xl tracking-tighter">
                    {percent}%
                </span>
            </div>
        </div>
        <p className="text-[10px] uppercase font-black text-white/40 tracking-[0.2em] group-hover:text-white/70 transition-colors">{title}</p>
    </motion.div>
);

const ProjectOverviewSection = ({ techLead, projects }: any) => {
    const featuredProject = projects && projects.length > 0 ? projects[0] : { name: "No Active Projects", progress: 0 };

    const phases = [
        { id: 'p1', name: 'Deployment', color: 'from-red-500 to-rose-600' },
        { id: 'p2', name: 'Testing', color: 'from-pink-500 to-rose-400' },
        { id: 'p3', name: 'Backend', color: 'from-emerald-400 to-teal-500' },
        { id: 'p4', name: 'Frontend', color: 'from-amber-400 to-orange-500' },
        { id: 'p5', name: 'UX/UI', color: 'from-indigo-400 to-purple-500' },
        { id: 'p6', name: 'Planning', color: 'from-blue-400 to-cyan-500' },
    ];

    const xAxisDates = ['22 Oct', '29 Oct', '8 Nov', '15 Nov', '22 Nov', '29 Nov', '8 Dec', '15 Dec'];

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springTransition, delay: 0.2 }}
            className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-8 rounded-[2rem] flex flex-col h-full relative overflow-hidden transition-all duration-300 hover:border-white/20"
        >
            <div className="flex justify-between items-end mb-8">
                <div>
                    <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Priority Feed</h3>
                    <h4 className="text-white text-3xl font-black uppercase tracking-tighter drop-shadow-md">{featuredProject.name}</h4>
                </div>
                <div className="text-right">
                    <p className="text-[10px] font-black uppercase text-white/40 tracking-widest mb-1">Status</p>
                    <div className="flex items-center gap-2 text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]"></span>
                        <span className="text-[10px] font-black uppercase tracking-wider">Active</span>
                    </div>
                </div>
            </div>

            <div className="mb-8">
                <div className="flex justify-between text-[10px] font-bold uppercase text-white/60 mb-2 tracking-widest">
                    <span>Progress</span>
                    <span className="text-red-400">{featuredProject.progress}%</span>
                </div>
                <div className="w-full bg-black/40 rounded-full h-3 overflow-hidden border border-white/5 shadow-inner">
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${featuredProject.progress}%` }}
                        transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
                        className="bg-gradient-to-r from-red-600 via-red-400 to-rose-400 h-full rounded-full shadow-[0_0_15px_rgba(248,113,113,0.5)]"
                    ></motion.div>
                </div>
            </div>

            <div className="flex-1 space-y-5">
                {phases.map((phase, idx) => (
                    <div key={phase.id} className="flex items-center text-[10px] font-bold uppercase tracking-widest text-white/40 group">
                        <span className="w-28 group-hover:text-white/80 transition-colors">{phase.name}</span>
                        <div className="flex-1 h-3 bg-black/30 rounded-full relative overflow-hidden border border-white/5">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: '40%' }}
                                transition={{ duration: 1, delay: 0.8 + (idx * 0.1), ease: "easeOut" }}
                                className={`absolute h-full rounded-full bg-gradient-to-r ${phase.color} opacity-80 shadow-lg`}
                                style={{ left: `${idx * 10}%` }}
                            ></motion.div>
                        </div>
                    </div>
                ))}
            </div>
            
            <div className="flex text-[9px] font-bold text-white/20 mt-8 justify-between pl-28 uppercase tracking-widest">
                {xAxisDates.map((d, i) => <span key={`date-${i}`}>{d}</span>)}
            </div>
        </motion.div>
    );
};

export default function DashboardClient({ data }: { data: any }) {
    const { client, project, talent, projectOverviewList, mockedData } = data;

    const getDeadlineInfo = (endDate: string | Date | null) => {
        if (!endDate) return { text: "No Date", isOver: false };
        const now = new Date();
        const end = new Date(endDate);
        const diffTime = end.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return { text: `${Math.abs(diffDays)}d over`, isOver: true };
        return { text: `${diffDays}d left`, isOver: false };
    };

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
                        transition={{ delay: 0.2 }}
                        className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2"
                    >
                        Enterprise Resource Overview
                    </motion.p>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                {/* KPI SECTION */}
                <div className="lg:col-span-4 grid grid-cols-2 gap-4">
                    <KPICard title="Clients" value={client.active} subtext="On Hold" subvalue={client.onHold} total={client.total} delay={0.1} />
                    <KPICard title="Projects" value={project.active} subtext="Archived" subvalue={project.total - project.active} total={project.total} delay={0.2} color="text-white" glowColor="rgba(255,255,255,0.05)" />
                    <KPICard title="Talent" value={talent.currentlyWorking} subtext="Lead" subvalue={1} total={talent.totalMembers} color="text-emerald-400" glowColor="rgba(52,211,153,0.1)" delay={0.3} />
                    <KPICard title="Revenue (₹)" value={data.billingData.totalRevenue} subtext="Outstanding" subvalue={data.billingData.outstanding} color="text-amber-400" glowColor="rgba(251,191,36,0.1)" delay={0.4} />
                </div>

                {/* PROJECT OVERVIEW */}
                <div className="lg:col-span-8">
                    <ProjectOverviewSection techLead={talent.techLead} projects={projectOverviewList} />
                </div>

                {/* WEEKLY CHART */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...springTransition, delay: 0.5 }}
                    className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-8 rounded-[2rem] lg:col-span-5 relative group transition-all duration-300 hover:border-white/20"
                >
                    <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-10">Weekly Utilization</h3>
                    <div className="h-56 flex items-end justify-between px-2">
                        {mockedData.weeklyHours.map((item: any, i: number) => (
                            <div key={`weekly-${item.day || i}`} className="flex flex-col items-center h-full justify-end group/bar relative w-full px-1">
                                <motion.div 
                                    initial={{ opacity: 0, y: 5 }}
                                    whileHover={{ opacity: 1, y: 0 }}
                                    className="text-[10px] font-bold text-white mb-2 absolute -top-8 opacity-0 group-hover/bar:opacity-100 transition-all bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10"
                                >
                                    {item.hours}h
                                </motion.div>
                                <motion.div
                                    initial={{ height: 0 }}
                                    animate={{ height: `${(item.hours / 10) * 100}%` }}
                                    transition={{ duration: 1, delay: 0.8 + (i * 0.1), type: "spring", stiffness: 100 }}
                                    className="w-full max-w-[40px] bg-white/5 border border-white/10 rounded-t-xl transition-all duration-300 group-hover/bar:bg-gradient-to-t group-hover/bar:from-red-600/80 group-hover/bar:to-rose-400/80 group-hover/bar:border-red-400/50 group-hover/bar:shadow-[0_0_15px_rgba(239,68,68,0.4)] cursor-pointer relative overflow-hidden"
                                >
                                </motion.div>
                                <span className="text-[10px] font-black uppercase text-white/30 mt-4 tracking-widest">{item.day}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* PROJECTS LIST */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...springTransition, delay: 0.6 }}
                    className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-8 rounded-[2rem] lg:col-span-4 transition-all duration-300 hover:border-white/20"
                >
                    <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-6">
                        Active Queue
                    </h3>
                    <div className="space-y-6">
                        {projectOverviewList && projectOverviewList.length > 0 ? (
                            projectOverviewList.slice(0, 5).map((p: any, index: number) => {
                                const deadline = getDeadlineInfo(p.endDate);
                                return (
                                    <motion.div 
                                        key={p.id || `live-proj-${index}`} 
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.8 + (index * 0.1) }}
                                        className="flex flex-col space-y-3 group cursor-pointer"
                                    >
                                        <div className="flex justify-between items-end">
                                            <span className="text-sm font-bold truncate pr-4 text-white/80 group-hover:text-white transition-colors">{p.name}</span>
                                            <span className={`text-[9px] font-black uppercase tracking-[0.1em] px-2 py-1 rounded-md bg-white/5 border ${deadline.isOver ? 'text-red-400 border-red-500/20' : 'text-emerald-400 border-emerald-500/20'}`}>
                                                {deadline.text}
                                            </span>
                                        </div>
                                        <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5">
                                            <motion.div 
                                                initial={{ width: 0 }}
                                                animate={{ width: `${p.progress}%` }}
                                                transition={{ duration: 1, delay: 1 + (index * 0.1), ease: "easeOut" }}
                                                className="bg-white/20 h-full rounded-full group-hover:bg-red-500 transition-colors duration-500"
                                            ></motion.div>
                                        </div>
                                    </motion.div>
                                );
                            })
                        ) : (
                            <p className="text-xs text-white/40 italic">No active projects found.</p>
                        )}
                    </div>
                </motion.div>

                {/* CIRCULAR DATA */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...springTransition, delay: 0.7 }}
                    className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-8 rounded-[2rem] flex flex-col md:flex-row items-center justify-around lg:col-span-3 transition-all duration-300 hover:border-white/20 gap-8"
                >
                    <MockCircularChart title="Effort" percent={mockedData.contributionPercentage} delay={0.9} color="#3b82f6" />
                    <MockCircularChart title="Output" percent={mockedData.salesPercentage} delay={1.1} color="#10b981" />
                </motion.div>

            </div>
        </div>
    );
}
