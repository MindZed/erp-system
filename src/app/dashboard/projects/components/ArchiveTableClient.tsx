"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import RestoreProjectButton from "@/app/components/crud/RestoreProjectButton";

const tableVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const rowVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 30 } }
};

export default function ArchiveTableClient({ projects, isAdmin, currentUserId }: { projects: any[], isAdmin: boolean, currentUserId?: string }) {
    if (projects.length === 0) {
        return (
            <tbody>
                <tr>
                    <td colSpan={5} className="px-6 py-20 text-center text-white/40 text-xs font-black uppercase italic tracking-widest">
                        The archive is currently empty or no records match your search.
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
                const canRestore = isAdmin || project.managerId === currentUserId;

                return (
                    <motion.tr 
                        key={project.id} 
                        variants={rowVariants}
                        className="hover:bg-white/5 transition-colors group relative"
                    >
                        <td className="px-6 py-5 whitespace-nowrap text-sm font-black uppercase tracking-wide">
                            {isAdmin ? (
                                <Link href={`/dashboard/projects/${project.id}`} className="text-white group-hover:text-red-400 transition-colors">
                                    {project.name}
                                </Link>
                            ) : (
                                <span className="text-white">{project.name}</span>
                            )}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-[10px] font-bold text-white/40 uppercase tracking-widest">
                            {project.client.name}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-[10px] font-mono text-white/60">
                            {project.deletedAt ? new Date(project.deletedAt).toLocaleDateString("en-GB") : "N/A"}
                        </td>
                        <td className="px-6 py-5 text-[10px] text-white/40 italic font-medium max-w-xs truncate tracking-wider" title={project.deleteReason || ""}>
                            {project.deleteReason || "No reason provided"}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-center">
                            <div className="flex justify-center items-center gap-3 opacity-50 group-hover:opacity-100 transition-opacity">
                                {canRestore ? (
                                    <div className="scale-110">
                                        <RestoreProjectButton projectId={project.id} />
                                    </div>
                                ) : (
                                    <span className="text-[9px] font-black uppercase text-red-500/50 bg-red-500/10 px-2 py-1 rounded">Access Denied</span>
                                )}
                                {isAdmin && (
                                    <>
                                        <span className="text-white/20">|</span>
                                        <div className="scale-110">
                                            <DeleteTargetButton
                                                targetId={project.id}
                                                target="project"
                                                targetName={project.name}
                                                isPermanent={true}
                                                className="p-2 bg-black/40 border border-white/10 rounded-xl hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all text-white"
                                            />
                                        </div>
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
