// src/app/dashboard/clients/page.tsx

import prisma from "@/lib/prisma";
import { ClientStatus } from "@prisma/client";
import Link from "next/link";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import ClientNotificationBar from "@/app/components/ClientNotificationBar";
import MindzedTableControls from "@/app/components/MindzedTableControls";
import { AkarIconsEdit, BasilAdd, RiBuilding2Fill } from "@/app/components/Svgs/svgs";

interface ClientListPageProps {
  searchParams: Promise<{
    status?: string;
    name?: string;
    message?: string;
    action?: string;
    search?: string; // Added for search input
    clientStatus?: string; // Rename to avoid conflict with notification 'status'
  }>;
}

const ClientListPage = async ({ searchParams }: ClientListPageProps) => {
  const { status, name, message, action, search, clientStatus } = await searchParams;

  // 1. Fetch Filtered Clients from Database
  const clients = await prisma.client.findMany({
    where: {
      AND: [
        // Filter by Client Status Enum
        clientStatus ? { status: clientStatus as ClientStatus } : {},
        // Search by Person Name or Company Name
        search
          ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { companyName: { contains: search, mode: 'insensitive' } },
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
    <div className="p-8 text-white bg-zBlack min-h-screen">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="inline-flex gap-3 text-3xl font-bold uppercase tracking-wide leading-none">
            Client <span className="text-primaryRed">Action</span> ({clients.length})
          </h1>
          <p className="text-zGrey-3 text-xs font-bold uppercase tracking-widest mt-2">
            Human Resources & Corporate Directory
          </p>
        </div>
        <Link
          href="/dashboard/clients/new"
          className="bg-primaryRed text-xs text-white py-3 px-6 rounded-2xl hover:bg-red-700 transition-all flex items-center justify-center gap-2 font-black uppercase tracking-widest shadow-lg shadow-primaryRed/20"
        >
          <BasilAdd className="h-6 w-6" /> New Client
        </Link>
      </div>

      {/* 2. INSERT THE CONTROL BAR HERE */}
      <div className="mb-6">
        <MindzedTableControls
          placeholder="Search corporate entities or leads..."
          filterKey="clientStatus"
          showReset={true}
          options={[
            { label: "Active", value: "ACTIVE", colorClass: "bg-green-600" },
            { label: "On Hold", value: "ON_HOLD", colorClass: "bg-amber-500" },
            { label: "Inactive", value: "INACTIVE", colorClass: "bg-zGrey-3" },
          ]}
        />
      </div>

      <ClientNotificationBar
        status={status}
        name={name}
        message={message}
        action={action}
      />

      <div className="bg-zGrey-1 shadow-2xl overflow-hidden rounded-2xl border border-zGrey-2">
        {sortedClients.length === 0 ? (
          <div className="p-20 text-center">
            <p className="text-zGrey-3 italic text-sm font-medium uppercase tracking-widest">
              No entities found matching your current filter criteria.
            </p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-zGrey-2">
            {/* ... Rest of the table remains exactly as your original code ... */}
            <thead className="bg-zBlack/50 text-zGrey-3 uppercase tracking-widest text-[12px] font-black">
              <tr>
                <th className="px-6 py-4 text-left">Client (Person / Company)</th>
                <th className="px-6 py-4 text-left">Contact Info</th>
                <th className="px-6 py-4 text-left">Industry</th>
                <th className="px-6 py-4 text-left">Status</th>
                <th className="px-6 py-4 text-left">Registered</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zGrey-2/30">
              {sortedClients.map((client) => (
                <tr key={client.id} className="hover:bg-zBlack/20 transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-zBlack rounded-full border border-zGrey-2 flex items-center justify-center text-primaryRed font-black text-sm uppercase">
                        {client.name.charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <span
                          className="text-sm font-black text-white uppercase tracking-wide leading-none"
                          style={{ wordSpacing: "0.2em" }}
                        >
                          {client.name}
                        </span>
                        <span
                          className="text-[10px] text-zGrey-3 font-bold uppercase tracking-widest mt-1"
                          style={{ wordSpacing: "0.2em" }}
                        >
                          {client.companyName || "Freelance / Independent"}
                        </span>
                      </div>

                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-zGrey-3">{client.contactEmail || "No Email"}</span>
                      <span className="text-[10px] text-zGrey-3 font-mono">{client.phone || ""}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-xs font-black text-zGrey-3 uppercase tracking-[0.1em]">
                    {client.industry || "General"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 inline-flex text-[10px] leading-5 font-black rounded-full border ${client.status === ClientStatus.ACTIVE ? "border-green-500/50 text-green-500 bg-green-500/5" :
                        client.status === ClientStatus.ON_HOLD ? "border-amber-500/50 text-amber-500 bg-amber-500/5" :
                          "border-zGrey-3/50 text-zGrey-3 bg-zBlack"
                      }`}>
                      {client.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-zGrey-3 font-mono">
                      {new Date(client.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex justify-center items-center gap-2">
                      <Link href={`/dashboard/clients/${client.id}`} title="Open Detailed CRM" className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-primaryRed hover:border-primaryRed text-white transition-all shadow-md">
                        <RiBuilding2Fill className="h-4 w-4" />
                      </Link>
                      <Link href={`/dashboard/clients/${client.id}/edit`} title="Edit Quick Info" className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-white hover:text-zBlack transition-all shadow-md">
                        <AkarIconsEdit className="h-4 w-4" />
                      </Link>
                      <DeleteTargetButton targetId={client.id} className="p-2 bg-zBlack border border-zGrey-2 rounded-lg hover:bg-red-900/50 transition-all shadow-md" target="client" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ClientListPage;