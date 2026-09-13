"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ClientStatus } from "@prisma/client";
import { AkarIconsEdit, RiBuilding2Fill } from "@/app/components/Svgs/svgs";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import HeroTooltip from "@/app/components/ui/HeroTooltip";

const tableVariants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: { staggerChildren: 0.1 }
    }
};

const rowVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 30 } }
};

export default function ClientTableClient({ clients }: { clients: any[] }) {
    if (clients.length === 0) {
        return (
            <tbody>
                <tr>
                    <td colSpan={6} className="px-6 py-20 text-center text-white/40 text-xs font-black uppercase tracking-[0.2em] italic">
                        No entities found matching your current filter criteria.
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
            {clients.map((client) => (
                <motion.tr 
                    key={client.id} 
                    variants={rowVariants}
                    className="hover:bg-white/5 transition-colors group relative"
                >
                    <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-black/40 rounded-full border border-white/10 flex items-center justify-center text-red-500 font-black text-lg uppercase shadow-[0_0_15px_rgba(239,68,68,0.2)] group-hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] group-hover:border-red-500/50 transition-all">
                                {client.name.charAt(0)}
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-black text-white uppercase tracking-wide leading-none group-hover:text-red-400 transition-colors">
                                    {client.name}
                                </span>
                                <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-1">
                                    {client.companyName || "Freelance / Independent"}
                                </span>
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col">
                            <span className="text-sm font-medium text-white/60">{client.contactEmail || "No Email"}</span>
                            <span className="text-[10px] text-white/40 font-mono">{client.phone || ""}</span>
                        </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-xs font-black text-white/40 uppercase tracking-[0.1em]">
                        {client.industry || "General"}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                        <span className={`px-4 py-1.5 text-[10px] font-black rounded-md border uppercase tracking-widest ${
                            client.status === ClientStatus.ACTIVE ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.1)]" :
                            client.status === ClientStatus.ON_HOLD ? "border-amber-500/30 text-amber-400 bg-amber-500/10 shadow-[0_0_10px_rgba(245,158,11,0.1)]" :
                            "border-white/10 text-white/40 bg-black/40"
                        }`}>
                            {client.status}
                        </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-xs font-bold text-white/40 font-mono tracking-widest">
                        {new Date(client.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                        <div className="flex justify-center items-center gap-3 opacity-50 group-hover:opacity-100 transition-opacity">
                            <HeroTooltip content="Open Detailed CRM" placement="top">
                                <Link href={`/dashboard/clients/${client.id}`} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/30 text-white transition-all">
                                    <RiBuilding2Fill className="h-4 w-4" />
                                </Link>
                            </HeroTooltip>
                            <HeroTooltip content="Edit Quick Info" placement="top">
                                <Link href={`/dashboard/clients/${client.id}/edit`} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/30 text-white transition-all">
                                    <AkarIconsEdit className="h-4 w-4" />
                                </Link>
                            </HeroTooltip>
                            <HeroTooltip content="Delete Client" placement="top">
                                <div className="scale-110">
                                    <DeleteTargetButton targetId={client.id} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all text-white" target="client" />
                                </div>
                            </HeroTooltip>
                        </div>
                    </td>
                </motion.tr>
            ))}
        </motion.tbody>
    );
}
