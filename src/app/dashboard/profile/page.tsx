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
        <div className="p-8 bg-zBlack min-h-screen text-white selection:bg-primaryRed selection:text-white">
            {/* --- BRANDED HEADER SECTION --- */}
            <header className="mb-12 border-b border-zGrey-2/30 pb-8 flex justify-between items-end">
                <div className="flex flex-col border-l-4 border-primaryRed pl-6">
                    <h1 className="inline-flex gap-3 text-5xl font-black uppercase tracking-tight leading-none">
                        User <span className="text-primaryRed">Profile</span>
                    </h1>
                    <p className="text-white text-[10px] font-black uppercase tracking-[0.4em] mt-4 opacity-80">
                        Secure Intelligence • Personal & Professional Identity
                    </p>
                </div>

                <div className="hidden md:block text-right">
                    <span className="text-[9px] text-zGrey-3 font-black uppercase tracking-widest block mb-1">Internal Status</span>
                    <span className="inline-flex gap-1.5 text-sm font-black text-primaryRed uppercase italic bg-primaryRed/10 px-3 py-1 rounded-lg border border-primaryRed/20">
                        Active <span>{user.role}</span>
                    </span>

                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* --- LEFT COLUMN: IDENTITY ARCHITECTURE (4 cols) --- */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-zGrey-1 p-10 rounded-[2.5rem] border border-zGrey-2 flex flex-col items-center text-center shadow-2xl relative overflow-hidden group">
                        {/* Subtle Background ID */}
                        <div className="absolute top-[-20px] right-[-10px] text-9xl font-black italic opacity-[0.03] select-none group-hover:opacity-[0.05] transition-opacity">
                            {user.role.charAt(0)}
                        </div>

                        {/* Avatar Architecture */}
                        <div className="relative mb-6">
                            <div className="w-40 h-40 bg-zBlack rounded-full border-4 border-zGrey-2 flex items-center justify-center overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] group-hover:border-primaryRed transition-all duration-500">
                                {user.image ? (
                                    <img
                                        src={user.image}
                                        alt={user.name || "User"}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-6xl font-black text-zGrey-2 group-hover:text-primaryRed transition-colors">
                                        {user.name?.charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 rounded-full border-4 border-zGrey-1 shadow-lg shadow-green-500/20" title="System Online" />
                        </div>

                        <h2 className="inline-flex gap-3 text-3xl font-black text-white uppercase tracking-tighter leading-tight">
                            {firstName} <span className="text-primaryRed">{lastName}</span>
                        </h2>

                        <div className="w-full h-px bg-gradient-to-r from-transparent via-zGrey-2 to-transparent my-8" />

                        {/* Identity Metadata */}
                        <div className="w-full space-y-6 text-left">
                            <div className="flex flex-col">
                                <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-[0.2em] mb-1">System Handle</span>
                                <span className="text-md font-bold text-white tracking-wide truncate">{user.email}</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-[0.2em] mb-1">Duty Mobile</span>
                                <span className="text-md font-bold text-white font-mono tracking-widest">{user.mobile || "NOT REGISTERED"}</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-[0.2em] mb-1">Activation Date</span>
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
                                className="w-full mt-10 py-4 bg-zBlack border border-zGrey-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] hover:bg-primaryRed hover:border-primaryRed hover:text-white transition-all text-zGrey-3 text-center"
                            >
                                Launch Professional CV
                            </a>
                        )}
                    </div>

                    {/* Security Note */}
                    <div className="p-6 border border-dashed border-zGrey-2 rounded-2xl opacity-70">
                        <p className="text-[8px] font-black uppercase text-center tracking-[0.3em] text-white leading-relaxed">
                            Encryption Active • Personal data is handled according to MindZed Privacy Protocol v4.0
                        </p>
                    </div>
                </div>

                {/* --- RIGHT COLUMN: MODIFICATION ENGINE (8 cols) --- */}
                <div className="lg:col-span-8">
                    <div className="bg-gradient-to-b from-zGrey-2/20 to-transparent p-[1px] rounded-[2.5rem]">
                        <div className="bg-zGrey-1 p-2 rounded-[2.5rem] shadow-2xl overflow-hidden border border-zGrey-2">
                            <ProfileForm
                                user={user}
                                currentUserRole={currentUserRole}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}