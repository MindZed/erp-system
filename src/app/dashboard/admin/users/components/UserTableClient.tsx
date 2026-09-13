"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { AkarIconsEdit, RiUser3Fill } from "@/app/components/Svgs/svgs";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import HeroTooltip from "@/app/components/ui/HeroTooltip";

const roleColorMap: Record<UserRole, HeroChipColor> = {
    ADMIN: "danger",
    MANAGER: "accent",
    EMPLOYEE: "success",
};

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

export default function UserTableClient({ users, currentUserId }: { users: any[], currentUserId?: string }) {
    if (users.length === 0) {
        return (
            <tbody>
                <tr>
                    <td colSpan={4} className="px-6 py-20 text-center text-white/40 text-xs font-black uppercase tracking-[0.2em] italic">
                        No personnel found matching these criteria.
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
            {users.map((user) => {
                const isOtherAdmin = user.role === UserRole.ADMIN && user.id !== currentUserId;
                const isSelf = user.id === currentUserId;

                return (
                    <motion.tr 
                        key={user.id} 
                        variants={rowVariants}
                        className="hover:bg-white/5 transition-colors group relative"
                    >
                        <td className="px-6 py-5 whitespace-nowrap">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-black/40 rounded-full border border-white/10 flex items-center justify-center text-red-500 font-black text-lg uppercase shadow-[0_0_15px_rgba(239,68,68,0.2)] group-hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] group-hover:border-red-500/50 transition-all">
                                    {user.name?.charAt(0) || "U"}
                                </div>
                                <div className="flex flex-col">
                                    <span
                                        className="inline-flex items-center gap-3 text-sm font-black text-white uppercase tracking-wide group-hover:text-red-400 transition-colors"
                                    >
                                        {user.name}
                                        {isSelf && (
                                            <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded border border-red-500/30">
                                                YOU
                                            </span>
                                        )}
                                    </span>
                                    <span className="text-xs text-white/40 font-bold lowercase italic">{user.email}</span>
                                </div>
                            </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                            <HeroChip
                                color={roleColorMap[user.role as UserRole] || "default"}
                                variant="soft"
                            >
                                {user.role}
                            </HeroChip>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-xs font-bold text-white/40 font-mono tracking-widest">
                            {new Date(user.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-center">
                            <div className="flex justify-center items-center gap-3 opacity-50 group-hover:opacity-100 transition-opacity">
                                <HeroTooltip content="View User Profile" placement="top">
                                    <Link href={`/dashboard/admin/users/${user.id}`} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/30 text-white transition-all">
                                        <RiUser3Fill className="h-4 w-4" />
                                    </Link>
                                </HeroTooltip>
                                <HeroTooltip content="Edit Role" placement="top">
                                    <Link href={`/dashboard/admin/users/${user.id}/edit`} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/30 text-white transition-all">
                                        <AkarIconsEdit className="h-4 w-4" />
                                    </Link>
                                </HeroTooltip>
                                {!isOtherAdmin && (
                                    <HeroTooltip content="Delete User" placement="top">
                                        <div className="scale-110">
                                            <DeleteTargetButton targetId={user.id} currentUserId={currentUserId} className="p-2.5 bg-black/40 border border-white/10 rounded-xl hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 transition-all text-white" target="user" />
                                        </div>
                                    </HeroTooltip>
                                )}
                            </div>
                        </td>
                    </motion.tr>
                );
            })}
        </motion.tbody>
    );
}
