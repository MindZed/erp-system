// src/app/dashboard/admin/users/[userId]/page.tsx
//READ ONLY PROFILE VIEW FOR ADMINS

import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { UserRole, AuditLog } from "@prisma/client";
import Link from "next/link";
import { MaterialSymbolsArrowBackRounded, AkarIconsEdit } from "@/app/components/Svgs/svgs";

interface PageProps {
  params: Promise<{ userId: string }>;
}

export default async function UserProfileHubPage({ params }: PageProps) {
  const session = await auth();
  const { userId } = await params;

  // RBAC: Only Admins/Managers can view other staff records
  if (session?.user?.role === UserRole.EMPLOYEE && session.user.id !== userId) {
    redirect("/dashboard/profile");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      auditLogs: {
        orderBy: { timestamp: "desc" },
        take: 10,
      },
    },
  });

  if (!user) notFound();

  // --- FIXED RENDER SKILLS HELPER ---
  const renderSkills = () => {
    // 1. Explicitly cast to handle JSON/String flexibility
    const skillsData = user.skills as string | string[] | null;

    if (!skillsData) {
      return <span className="text-[12px] text-zGrey-3 italic uppercase tracking-widest font-bold">No verified skills.</span>;
    }

    // 2. Convert to array with explicit string typing
    let skillsArray: string[] = [];
    if (typeof skillsData === 'string') {
      skillsArray = skillsData.split(',').filter((s: string) => s.trim() !== '');
    } else if (Array.isArray(skillsData)) {
      skillsArray = skillsData;
    }

    if (skillsArray.length === 0) {
      return <span className="text-[12px] text-zGrey-3 italic uppercase tracking-widest font-bold">No verified skills.</span>;
    }

    return skillsArray.map((skill: string, index: number) => (
      <span
        key={`${skill}-${index}`}
        className="px-4 py-2 bg-zBlack border border-zGrey-2 rounded-xl text-[12px] font-black text-white uppercase tracking-widest hover:border-primaryRed transition-colors"
      >
        {skill.trim()}
      </span>
    ));
  };

  const nameParts = (user.name || "System User").split(" ");
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ");

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white">
      {/* --- HEADER --- */}
      <header className="mb-12 flex justify-between items-start">
        <div>
          <Link href="/dashboard/admin/users" className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-xs font-black uppercase tracking-widest mb-6 group w-fit">
            <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Directory
          </Link>
          <h1 className="inline-flex gap-4 text-5xl font-black uppercase leading-none tracking-tight">
            {firstName} <span className="text-primaryRed">{lastName}</span>
          </h1>
          <p className="text-zGrey-3 text-[12px] font-black uppercase tracking-[0.2em] mt-4">
            MindZed Certified Personnel • Record ID: {user.id.slice(-8).toUpperCase()}
          </p>
        </div>

        <div className="flex flex-col items-end gap-4">
          <div className="bg-zGrey-1 px-6 py-4 rounded-2xl border border-zGrey-2 shadow-2xl text-center">
            <span className="text-[10px] text-zGrey-3 font-black uppercase block tracking-[0.2em] mb-1">Authorization</span>
            <span className="text-sm font-black text-primaryRed uppercase italic tracking-[0.15em]">{user.role}</span>
          </div>
          {session?.user?.role === UserRole.ADMIN && (
            <Link href={`/dashboard/admin/users/${user.id}/edit`} className="p-3 bg-zGrey-1 border border-zGrey-2 rounded-xl hover:border-primaryRed transition-all group">
              <AkarIconsEdit className="h-5 w-5 text-zGrey-3 group-hover:text-primaryRed" />
            </Link>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* --- LEFT: IDENTITY ARCHITECTURE (MATCHES PROFILE PAGE) --- */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-zGrey-1 p-10 rounded-[2.5rem] border border-zGrey-2 flex flex-col items-center text-center shadow-2xl relative overflow-hidden group">

            {/* Subtle Background Role Letter */}
            <div className="absolute top-[-20px] right-[-10px] text-9xl font-black italic opacity-[0.03] select-none group-hover:opacity-[0.05] transition-opacity">
              {user.role.charAt(0)}
            </div>

            {/* Avatar */}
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

              {/* Online Indicator */}
              <div
                className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 rounded-full border-4 border-zGrey-1 shadow-lg shadow-green-500/20"
                title="System Online"
              />
            </div>

            {/* Name */}
            <h2 className="inline-flex gap-3 text-3xl font-black text-white uppercase leading-tight italic">
              <span>{firstName}</span>
              <span className="text-primaryRed">{lastName}</span>
            </h2>

            {/* Divider */}
            <div className="w-full h-px bg-gradient-to-r from-transparent via-zGrey-2 to-transparent my-8" />

            {/* Identity Metadata */}
            <div className="w-full space-y-6 text-left">
              <div className="flex flex-col">
                <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-[0.2em] mb-1">
                  System Handle
                </span>
                <span className="text-sm font-bold italic text-white truncate tracking-[0.1em]">
                  {user.email}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-[0.2em] mb-1">
                  Duty Mobile
                </span>
                <span className="text-sm font-bold text-white font-mono tracking-widest">
                  {user.mobile || "NOT REGISTERED"}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-[10px] text-zGrey-3 font-black uppercase tracking-[0.2em] mb-1">
                  Activation Date
                </span>
                <span className="text-sm font-bold text-white uppercase italic tracking-wide">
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
          <div className="p-6 border border-dashed border-zGrey-2 rounded-2xl opacity-60">
            <p className="text-[9px] font-black uppercase text-center tracking-[0.3em] text-white leading-relaxed">
              Encryption Active • Personal data is handled according to MindZed Privacy Protocol v4.0
            </p>
          </div>
        </div>


        {/* --- RIGHT: INTELLIGENCE & AUDIT --- */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-primaryRed mb-4 border-b border-zGrey-2 pb-2">Member Biography</h3>
            <p className="text-md font-medium text-zGrey-3 leading-relaxed italic">
              {user.bio || "No biographical intelligence provided."}
            </p>
          </div>

          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">Validated Competencies</h3>
            <div className="flex flex-wrap gap-3">
              {renderSkills()}
            </div>
          </div>

          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
            <h3 className="text-sm font-black uppercase tracking-[0.2em] text-white mb-6 border-b border-zGrey-2 pb-2 flex justify-between items-center">
              System Audit Trail
              <span className="text-[10px] text-zGrey-3 font-bold uppercase tracking-widest">Encrypted Logs</span>
            </h3>
            <div className="space-y-3">
              {user.auditLogs?.map((log: AuditLog) => (
                <div key={log.id} className="flex items-center justify-between p-4 bg-zBlack/40 rounded-xl border border-zGrey-2/30">
                  <div>
                    <span className="text-[9px] font-black text-primaryRed uppercase italic block mb-1">{log.action.replace('_', ' ')}</span>
                    <p className="text-xs font-bold text-zGrey-3">{log.details}</p>
                  </div>
                  <div className="text-right text-[10px] font-mono text-zGrey-3 opacity-60">
                    {new Date(log.timestamp).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}