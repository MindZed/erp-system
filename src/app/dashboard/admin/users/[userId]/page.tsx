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
        return <span className="text-[10px] text-zGrey-3 italic uppercase tracking-widest font-bold">No verified skills.</span>;
    }

    // 2. Convert to array with explicit string typing
    let skillsArray: string[] = [];
    if (typeof skillsData === 'string') {
        skillsArray = skillsData.split(',').filter((s: string) => s.trim() !== '');
    } else if (Array.isArray(skillsData)) {
        skillsArray = skillsData;
    }

    if (skillsArray.length === 0) {
        return <span className="text-[10px] text-zGrey-3 italic uppercase tracking-widest font-bold">No verified skills.</span>;
    }

    return skillsArray.map((skill: string, index: number) => (
      <span 
        key={`${skill}-${index}`} 
        className="px-4 py-2 bg-zBlack border border-zGrey-2 rounded-xl text-[10px] font-black text-white uppercase tracking-widest hover:border-primaryRed transition-colors"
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
          <h1 className="text-5xl font-black uppercase italic leading-none tracking-tighter">
            {firstName} <span className="text-primaryRed">{lastName}</span>
          </h1>
          <p className="text-zGrey-3 text-[10px] font-black uppercase tracking-[0.4em] mt-4">
             MindZed Certified Personnel • Record ID: {user.id.slice(-8).toUpperCase()}
          </p>
        </div>

        <div className="flex flex-col items-end gap-4">
            <div className="bg-zGrey-1 px-6 py-4 rounded-2xl border border-zGrey-2 shadow-2xl text-right">
                <span className="text-[9px] text-zGrey-3 font-black uppercase block tracking-[0.2em] mb-1">Authorization</span>
                <span className="text-sm font-black text-primaryRed uppercase italic tracking-tighter">{user.role}</span>
            </div>
            {session?.user?.role === UserRole.ADMIN && (
                <Link href={`/dashboard/admin/users/${user.id}/edit`} className="p-3 bg-zGrey-1 border border-zGrey-2 rounded-xl hover:border-primaryRed transition-all group">
                    <AkarIconsEdit className="h-5 w-5 text-zGrey-3 group-hover:text-primaryRed" />
                </Link>
            )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* --- LEFT: IDENTITY CARD --- */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-zGrey-1 p-10 rounded-[2.5rem] border border-zGrey-2 shadow-2xl relative overflow-hidden group">
            <div className="w-24 h-24 bg-zBlack rounded-3xl border-2 border-zGrey-2 flex items-center justify-center mb-8 text-4xl font-black text-primaryRed shadow-2xl">
              {user.name?.charAt(0)}
            </div>
            
            <h2 className="text-2xl font-black uppercase tracking-tighter italic">{user.name}</h2>
            <div className="w-full h-px bg-gradient-to-r from-zGrey-2 to-transparent my-8" />

            <div className="space-y-6">
              <div>
                <span className="text-[9px] text-zGrey-3 font-black uppercase tracking-widest block mb-1">Corporate Communication</span>
                <p className="text-sm font-bold text-white break-all">{user.email}</p>
              </div>
              <div>
                <span className="text-[9px] text-zGrey-3 font-black uppercase tracking-widest block mb-1">Mobile Access</span>
                <p className="text-sm font-bold text-white font-mono">{user.mobile || "UNREGISTERED"}</p>
              </div>
              <div>
                <span className="text-[9px] text-zGrey-3 font-black uppercase tracking-widest block mb-1">Network Activation</span>
                <p className="text-sm font-bold text-white uppercase italic">
                   {new Date(user.joinedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}
                </p>
              </div>
              {user.cvUrl && (
                  <a href={user.cvUrl} target="_blank" className="block w-full text-center py-4 bg-zBlack border border-zGrey-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] hover:bg-white hover:text-zBlack transition-all">
                      Open Credentials File
                  </a>
              )}
            </div>
          </div>
        </div>

        {/* --- RIGHT: INTELLIGENCE & AUDIT --- */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primaryRed mb-4 border-b border-zGrey-2 pb-2">Member Biography</h3>
            <p className="text-sm font-medium text-zGrey-3 leading-relaxed italic">
              {user.bio || "No biographical intelligence provided."}
            </p>
          </div>

          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">Validated Competencies</h3>
            <div className="flex flex-wrap gap-3">
              {renderSkills()}
            </div>
          </div>

          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white mb-6 border-b border-zGrey-2 pb-2 flex justify-between items-center">
              System Audit Trail
              <span className="text-[9px] text-zGrey-3 font-bold uppercase tracking-widest">Encrypted Logs</span>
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