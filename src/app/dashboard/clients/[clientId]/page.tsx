// src/app/dashboard/clients/[clientId]/page.tsx

import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import ClientProfileForm from "@/app/components/ClientProfileForm";
import Link from "next/link";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import ClientTabs from "../components/ClientTabs";

interface PageProps {
  params: Promise<{ clientId: string }>;
}

export default async function ClientDetailPage({ params }: PageProps) {
  const session = await auth();
  const { clientId } = await params;

  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as { role: UserRole }).role;
  if (userRole === UserRole.EMPLOYEE) redirect("/dashboard");

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      projects: {
        where: { isArchived: false },
        select: {
          id: true,
          name: true,
          status: true,
          progress: true,
          endDate: true
        },
        orderBy: { createdAt: "desc" },
      },
      invoices: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!client) notFound();

  const nameParts = client.name.split(" ");
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ");

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16 text-white">
      {/* --- HEADER --- */}
      <header className="mb-10 flex justify-between items-start">
        <div>
          <Link
            href="/dashboard/clients"
            className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-xs font-black uppercase tracking-widest mb-6 group w-fit"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Directory
          </Link>

          <h1 className="inline-flex gap-2 text-5xl font-black uppercase text-white leading-[0.8]">
            {firstName} <span className="text-primaryRed">{lastName}</span>
          </h1>
          <div className="flex items-center gap-2 mt-4">
            <span className="h-[2px] w-8 bg-primaryRed" />
            <p className="text-zGrey-3 text-xs font-black uppercase tracking-[0.2em]">
              Representing <span className="text-white italic">{client.companyName || "Independent Entity"}</span>
            </p>
          </div>
        </div>

        <div className="bg-zGrey-1 px-6 py-4 rounded-2xl border border-zGrey-2 shadow-2xl text-center">
          <span className="text-[9px] text-white font-black uppercase block tracking-[0.2em] mb-1 opacity-90">Lead Status</span>
          <span className="text-sm font-black text-primaryRed uppercase italic tracking-tighter">
            {client.status}
          </span>
        </div>
      </header>

      {/* --- STATS ROW --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-zGrey-1 border border-zGrey-2 p-6 rounded-2xl shadow-xl">
          <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest block mb-2 font-mono">Industry</span>
          <p className="text-xl font-black text-white truncate tracking-wide uppercase">{client.industry || "General"}</p>
        </div>
        <div className="bg-zGrey-1 border border-zGrey-2 p-6 rounded-2xl shadow-xl">
          <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest block mb-2 font-mono">Fiscal ID</span>
          <p className="text-xl font-black text-white tracking-wider uppercase">{client.gstId || "N/A"}</p>
        </div>
        <div className="bg-zGrey-1 border border-zGrey-2 p-6 rounded-2xl shadow-xl group">
          <span className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest block mb-2 font-mono">Load</span>
          <p className="inline-flex items-baseline gap-3 text-xl font-black text-white">
            {client.projects.length}
            <span
              className="text-zGrey-3 text-xs not-italic uppercase tracking-wide"
              style={{ wordSpacing: "0.4em" }}
            >
              Active Projects
            </span>
          </p>


        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* --- LEFT COLUMN: IDENTITY & PROJECTS --- */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-2xl relative overflow-hidden">
            {/* Bio/Contact info remains here as per your original code */}
            <div className="w-14 h-14 bg-zBlack rounded-2xl border-2 border-zGrey-2 flex items-center justify-center mb-6 text-xl font-black text-primaryRed shadow-2xl">
              {client.name.charAt(0).toUpperCase()}
            </div>
            <h2 className="inline-flex gap-3 text-2xl font-black text-white uppercase tracking-wide leading-tight">{client.name}</h2>
            <p className="text-primaryRed text-[12px] font-black uppercase tracking-[0.2em] mt-1">{client.companyName || "Freelance"}</p>
            <div className="w-full h-px bg-gradient-to-r from-zGrey-2 to-transparent my-8" />

            <div className="space-y-4 text-sm">
              <div>
                <span className="text-[12px] text-zGrey-3 font-black uppercase block tracking-widest mb-1">Direct Channel</span>
                <p className="font-bold">{client.contactEmail}</p>
              </div>
              {client.website && (
                <div>
                  <span className="text-[12px] text-zGrey-3 font-black uppercase block tracking-widest mb-1">Web Presence</span>
                  <a href={`https://${client.website}`} className="text-blue-400 hover:text-primaryRed transition-colors truncate block">
                    {client.website}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* NEW: ENHANCED ENGAGEMENTS LIST */}
          <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
            <h3 className="text-sm text-center font-black uppercase tracking-widest text-primaryRed mb-6 border-b border-zGrey-2 pb-3">Active Engagements</h3>
            <div className="space-y-4">
              {client.projects.map((project) => (
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  key={project.id}
                  className="group flex flex-col p-4 bg-zBlack/40 rounded-xl border border-zGrey-2/30 hover:border-primaryRed/50 transition-all"
                >
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[11px] font-black uppercase tracking-tight group-hover:text-primaryRed transition-colors">
                      {project.name}
                    </span>
                    <span className="text-[8px] bg-zBlack px-2 py-0.5 rounded text-primaryRed font-black uppercase italic border border-zGrey-2">
                      {project.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="w-full bg-zGrey-2/30 h-1 rounded-full overflow-hidden">
                    <div className="bg-primaryRed h-full transition-all duration-1000" style={{ width: `${project.progress}%` }} />
                  </div>
                  <div className="flex justify-between mt-2">
                    <span className="text-[8px] text-zGrey-3 font-bold uppercase italic">
                      Due: {project.endDate ? new Date(project.endDate).toLocaleDateString() : "TBD"}
                    </span>
                    <span className="text-[8px] text-zGrey-3 font-mono">{project.progress}%</span>
                  </div>
                </Link>
              ))}

              {client.projects.length === 0 && (
                <p
                  className="text-[12px] text-zGrey-3 font-bold uppercase italic text-center py-4 opacity-50"
                  style={{ wordSpacing: "0.4em" }}
                >
                  No Active Engagements
                </p>

              )}
            </div>

            {/* QUICK LINK TO INITIALIZE PROJECT FOR THIS CLIENT */}
            <Link
              href={`/dashboard/projects/new?clientId=${client.id}`}
              className="mt-6 block text-center py-3 bg-zBlack border border-zGrey-2 rounded-xl text-[12px] font-black uppercase tracking-widest hover:bg-white hover:text-zBlack transition-all"
            >
              + Initialize New Project
            </Link>
          </div>
        </div>

        {/* --- RIGHT COLUMN: DETAILED FORM / TABS --- */}
        <div className="lg:col-span-2">
          <ClientTabs client={client} />
        </div>
      </div>
    </div>
  );
}