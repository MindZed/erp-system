// src/app/dashboard/profile/page.tsx

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import ProfileForm from "@/app/components/ProfileForm";

/**
 * USER PROFILE PAGE
 * High-Contrast MindZed Identity View
 */
export default async function ProfilePage() {
    const session = await auth();

    // 1. Authentication Check
    if (!session?.user?.id) {
        redirect("/login");
    }

    // 2. Fetch User Data
    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            image: true,
            bio: true,
            mobile: true,
            cvUrl: true,
            skills: true,
            joinedAt: true,
            mustChangePassword: true,
            department: true,
            designation: true,
        },
    });

    if (!user) {
        redirect("/dashboard");
    }

    const currentUserRole = (session.user as { role: UserRole }).role;

    // Formatting for the branded header
    const nameParts = (user.name || "System User").split(" ");
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(" ");

    return (
        <div className="p-4 md:p-8 bg-transparent min-h-screen text-white selection:bg-red-500/30">
            {/* --- BRANDED HEADER SECTION --- */}
            <header className="mb-12 border-b border-white/10 pb-8 flex justify-between items-end">
                <div className="flex flex-col border-l-4 border-red-500 pl-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
                    <h1 className="inline-flex gap-3 text-5xl font-black uppercase tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70">
                        User <span className="text-red-500 bg-none text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-500">Profile</span>
                    </h1>
                    <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.4em] mt-4">
                        Secure Intelligence • Personal & Professional Identity
                    </p>
                </div>

                <div className="hidden md:block text-right">
                    <span className="text-[9px] text-white/40 font-black uppercase tracking-widest block mb-1">Internal Status</span>
                    <span className="inline-flex gap-1.5 text-sm font-black text-primaryRed uppercase italic bg-primaryRed/10 px-3 py-1 rounded-lg border border-primaryRed/20">
                        Active <span>{user.role}</span>
                    </span>

                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* --- LEFT COLUMN: IDENTITY ARCHITECTURE (4 cols) --- */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-[#131313]/80 backdrop-blur-xl p-10 rounded-[2.5rem] border border-white/5 flex flex-col items-center text-center shadow-2xl relative overflow-hidden group transition-all hover:border-white/10">
                        {/* Subtle Background ID */}
                        <div className="absolute top-[-20px] right-[-10px] text-9xl font-black italic opacity-[0.03] select-none group-hover:opacity-[0.05] transition-opacity">
                            {user.role.charAt(0)}
                        </div>

                        {/* Avatar Architecture */}
                        <div className="relative mb-6">
                            <div className="w-40 h-40 bg-black/40 rounded-full border-4 border-white/10 flex items-center justify-center overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] group-hover:border-red-500 transition-all duration-500">
                                {user.image ? (
                                    <img
                                        src={user.image}
                                        alt={user.name || "User"}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-6xl font-black text-white/20 group-hover:text-red-500 transition-colors drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
                                        {user.name?.charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <div className="absolute bottom-2 right-2 w-6 h-6 bg-emerald-500 rounded-full border-4 border-[#131313] shadow-[0_0_15px_rgba(16,185,129,0.5)]" title="System Online" />
                        </div>

                        <h2 className="inline-flex gap-3 text-3xl font-black text-white uppercase tracking-tighter leading-tight drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                            {firstName} <span className="text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">{lastName}</span>
                        </h2>

                        <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-8" />

                        {/* Identity Metadata */}
                        <div className="w-full space-y-6 text-left">
                            <div className="flex flex-col">
                                <span className="text-[12px] text-white/40 font-black uppercase tracking-[0.2em] mb-1">System Handle</span>
                                <span className="text-md font-bold text-white tracking-wide truncate">{user.email}</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-[12px] text-white/40 font-black uppercase tracking-[0.2em] mb-1">Duty Mobile</span>
                                <span className="text-md font-bold text-white font-mono tracking-widest">{user.mobile || "NOT REGISTERED"}</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-[12px] text-white/40 font-black uppercase tracking-[0.2em] mb-1">Activation Date</span>
                                <span className="text-md font-bold text-white uppercase italic tracking-wide">
                                    {new Date(user.joinedAt)
                                        .toLocaleDateString("en-GB", {
                                            day: "2-digit",
                                            month: "long",
                                            year: "numeric",
                                        })
                                        .replace(/ (\w+) /, " $1, ")}
                                </span>

                            </div>
                        </div>

                        {/* CV ACTION */}
                        {user.cvUrl && (
                            <a
                                href={user.cvUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full mt-10 py-4 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] hover:border-red-500 hover:text-red-400 hover:bg-red-500/10 hover:shadow-[0_0_20px_rgba(239,68,68,0.2)] transition-all text-white/60 text-center"
                            >
                                Launch Professional CV
                            </a>
                        )}
                    </div>

                    {/* Security Note */}
                    <div className="p-6 border border-dashed border-white/10 rounded-2xl opacity-70 bg-black/20 backdrop-blur-sm">
                        <p className="text-[8px] font-black uppercase text-center tracking-[0.3em] text-white/60 leading-relaxed">
                            Encryption Active • Personal data is handled according to MindZed Privacy Protocol v4.0
                        </p>
                    </div>
                </div>

                {/* --- RIGHT COLUMN: MODIFICATION ENGINE (8 cols) --- */}
                <div className="lg:col-span-8">
                    <div className="h-full">
                        <ProfileForm
                            user={user}
                            currentUserRole={currentUserRole}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}