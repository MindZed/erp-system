"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ProjectStatus, Priority } from "@prisma/client";
import { AkarIconsEdit, RiBuilding2Fill } from "@/app/components/Svgs/svgs";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import HeroTooltip from "@/app/components/ui/HeroTooltip";

const tableVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const rowVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 30 } }
};

const statusColorMap: Record<ProjectStatus, HeroChipColor> = {
    PENDING: "default",
    ACTIVE: "accent",
    COMPLETED: "success",
    ON_HOLD: "warning",
    DELAYED: "warning",
    CANCELLED: "danger",
};

const priorityColorMap: Record<Priority, HeroChipColor> = {
    LOW: "default",
    MEDIUM: "accent",
    HIGH: "warning",
    URGENT: "danger",
};

export default function ProjectTableClient({ projects, isManagerOrAdmin }: { projects: any[], isManagerOrAdmin: boolean }) {
    if (projects.length === 0) {
        return (
            <tbody>
                <tr>
                    <td colSpan={6} className="px-6 py-20 text-center text-white/40 text-xs font-black uppercase italic tracking-widest">
                        No results matched your filters.
                    </td>
                </tr>
            </tbody>
        );
    }

    return (
        <motion.tbody 
            variants={tableVariants}
            initial="hidden"
            animate="show"
            className="divide-y divide-white/5"
        >
            {projects.map((project) => {
                const totalQuoted = project.budgetAmount || (project.tasks || []).reduce((sum: number, t: any) => sum + (t.price || 0), 0);
                const totalBilled = (project.tasks || []).filter((t: any) => t.invoiceId).reduce((sum: number, t: any) => sum + (t.price || 0), 0);
                
                return (
                <motion.tr 
                    key={project.id} 
                    variants={rowVariants}
                    className="hover:bg-white/5 transition-colors group relative"
                >
                    <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col">
                            <Link
                                href={`/dashboard/projects/${project.id}`}
                                className="text-md font-black text-white uppercase tracking-wide group-hover:text-red-400 transition-colors"
                            >
                                {project.name}
                            </Link>
                            <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-1">
                                Due: {project.endDate ? new Date(project.endDate).toLocaleDateString("en-GB", { day: '2-digit', month: 'short' }) : "---"}
                            </span>
                        </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                        <div className="inline-flex gap-1 flex-col text-sm font-bold text-white uppercase tracking-wide">
                            <span>{project.client.name}</span>
                            <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">
                                manager: {project.manager.name}
                            </span>
                        </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                        <HeroChip
                            color={statusColorMap[project.status as ProjectStatus]}
                            variant="soft"
                        >
                            {project.status.replace("_", " ")}
                        </HeroChip>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                        <HeroChip
                            color={priorityColorMap[project.priority as Priority]}
                            variant="secondary"
                        >
                            {project.priority}
                        </HeroChip>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col items-center">
                            <div className="w-24 bg-black/40 border border-white/10 rounded-full h-1.5 overflow-hidden mb-1">
                                <div className="bg-gradient-to-r from-red-600 to-rose-600 h-full shadow-[0_0_10px_rgba(239,68,68,0.5)]" style={{ width: `${project.progress}%` }}></div>
                            </div>
                            <span className="text-[10px] font-black text-white/40 font-mono">{project.progress}%</span>
                        </div>
                    </td>
                    {isManagerOrAdmin && (
                        <td className="px-6 py-5 whitespace-nowrap text-right">
                            <div className="flex flex-col items-end">
                                <span className="text-[10px] font-black uppercase text-emerald-400 tracking-widest">
                                    ₹{totalQuoted.toLocaleString()}
                                </span>
                                <span className="text-[9px] font-black uppercase text-white/40 tracking-widest mt-1">
                                    Billed: ₹{totalBilled.toLocaleString()}
                                </span>
                            </div>
                        </td>
                    )}
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                        <div className="flex justify-center items-center gap-3 opacity-50 group-hover:opacity-100 transition-opacity">
                            <HeroTooltip content="Open Details" placement="top">
                                <Link href={`/dashboard/projects/${project.id}`} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/30 text-white transition-all">
                                    <RiBuilding2Fill className="h-4 w-4" />
                                </Link>
                            </HeroTooltip>
                            {isManagerOrAdmin && (
                                <>
                                    <HeroTooltip content="Edit Project" placement="top">
                                        <Link href={`/dashboard/projects/${project.id}/edit`} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/30 text-white transition-all">
                                            <AkarIconsEdit className="h-4 w-4" />
                                        </Link>
                                    </HeroTooltip>
                                    <HeroTooltip content="Delete Project" placement="top">
                                        <div className="scale-110">
                                            <DeleteTargetButton targetId={project.id} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all text-white" target="project" targetName={project.name} />
                                        </div>
                                    </HeroTooltip>
                                </>
                            )}
                        </div>
                    </td>
                </motion.tr>
            );
        })}
        </motion.tbody>
    );
}
