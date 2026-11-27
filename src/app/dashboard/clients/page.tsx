// src/app/dashboard/clients/page.tsx

import prisma from "@/lib/prisma";
import { ClientStatus } from "@prisma/client";
import Link from "next/link";
import ClientNotificationBar from "@/app/components/ClientNotificationBar";
import MindzedTableControls from "@/app/components/MindzedTableControls";
import { BasilAdd } from "@/app/components/Svgs/svgs";
import ClientTableClient from "./components/ClientTableClient";

interface ClientListPageProps {
  searchParams: Promise<{
    status?: string;
    name?: string;
    message?: string;
    action?: string;
    search?: string;
    clientStatus?: string;
    archived?: string;
  }>;
}

const ClientListPage = async ({ searchParams }: ClientListPageProps) => {
  const { status, name, message, action, search, clientStatus, archived } = await searchParams;
  const showArchived = archived === "true";

  const clients = await prisma.client.findMany({
    where: {
      isArchived: showArchived,
      AND: [
        clientStatus ? { status: clientStatus as ClientStatus } : {},
        search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { companyName: { contains: search, mode: "insensitive" } },
              ],
            }
          : {},
      ],
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      companyName: true,
      contactEmail: true,
      phone: true,
      status: true,
      preferredCurrency: true,
      isArchived: true,
      createdAt: true,
      industry: true,
    },
  });

  const statusOrder: Record<ClientStatus, number> = {
    ACTIVE: 1,
    ON_HOLD: 2,
    INACTIVE: 3,
  };

  const sortedClients = [...clients].sort(
    (a, b) => statusOrder[a.status] - statusOrder[b.status]
  );

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-transparent selection:bg-red-500/30">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="inline-flex gap-3 text-5xl md:text-6xl font-black uppercase tracking-tighter items-center">
            Client <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">{showArchived ? "Archive" : "Directory"}</span>
            <span className="text-2xl text-white/30 ml-2 font-bold tracking-widest">({clients.length})</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Client &amp; Corporate Account Directory
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={showArchived ? "/dashboard/clients" : "/dashboard/clients?archived=true"}
            className="bg-white/5 hover:bg-white/10 text-xs text-white/70 hover:text-white py-3 px-5 rounded-xl border border-white/10 transition-all font-black uppercase tracking-[0.15em]"
          >
            {showArchived ? "Active Clients" : "View Archived"}
          </Link>
          <Link
            href="/dashboard/clients/new"
            className="bg-gradient-to-r from-red-600 to-rose-600 text-xs text-white py-3 px-6 rounded-xl hover:from-red-500 hover:to-rose-500 transition-all flex items-center justify-center gap-2 font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1"
          >
            <BasilAdd className="h-6 w-6" /> New Client
          </Link>
        </div>
      </div>

      <div className="mb-8">
        <MindzedTableControls
          placeholder="Search corporate entities or contacts..."
          filterKey="clientStatus"
          showReset={true}
          options={[
            { label: "Active", value: "ACTIVE", colorClass: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)]" },
            { label: "On Hold", value: "ON_HOLD", colorClass: "text-amber-400 bg-amber-500/10 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]" },
            { label: "Inactive", value: "INACTIVE", colorClass: "text-white/40 bg-black/40 border-white/10" },
          ]}
        />
      </div>

      <ClientNotificationBar
        status={status}
        name={name}
        message={message}
        action={action}
      />

      <div className="bg-[#131313]/80 backdrop-blur-xl shadow-2xl overflow-hidden rounded-[2rem] border border-white/5 transition-all duration-300 hover:border-white/10">
        <table className="min-w-full divide-y divide-white/5">
          <thead className="bg-black/40 text-white/40 uppercase tracking-[0.2em] text-[10px] font-black border-b border-white/10">
            <tr>
              <th className="px-6 py-5 text-left">Client (Person / Company)</th>
              <th className="px-6 py-5 text-left">Contact Info</th>
              <th className="px-6 py-5 text-left">Industry &amp; Currency</th>
              <th className="px-6 py-5 text-left">Status</th>
              <th className="px-6 py-5 text-left">Registered</th>
              <th className="px-6 py-5 text-center">Actions</th>
            </tr>
          </thead>
          <ClientTableClient clients={sortedClients} />
        </table>
      </div>
    </div>
  );
};

export default ClientListPage;
