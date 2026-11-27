import prisma from "@/lib/prisma";
import Link from "next/link";
import EditClientForm from "../../components/EditClientForm";
import { notFound } from "next/navigation";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";

interface PageProps {
  params: Promise<{ clientId: string }>;
}

export default async function EditClientPage({ params }: PageProps) {
  
  const { clientId } = await params;

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: {
      id: true,
      name: true,        
      companyName: true, 
      contactEmail: true,
      phone: true,
      status: true,
      preferredCurrency: true,
    },
  });

  if (!client) {
    notFound(); 
  }

  return (
    <div className="w-full px-6 py-6 min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16 text-white bg-transparent flex flex-col items-center selection:bg-red-500/30">
      {/* HEADER AREA */}
      <div className="w-full max-w-2xl mb-8">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="inline-flex gap-2 text-4xl font-black uppercase tracking-tighter">
              Modify <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Client</span>
            </h1>
            <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-2">
              Editing: <span className="text-white font-bold">{client.name}</span> 
            </p>
            {client.companyName && (
              <p className="text-white/30 text-[10px] font-black uppercase tracking-[0.3em] mt-1">
                @ <span className="text-red-400">{client.companyName}</span>
              </p>
            )}
          </div>
          <Link
            href="/dashboard/clients"
            className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-xs font-black uppercase tracking-widest mb-6 w-fit group"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
            Back to List
          </Link>
        </div>
      </div>

      {/* FORM CONTAINER */}
      <div className="w-full max-w-2xl">
        <EditClientForm initialClient={client} />
      </div>

      {/* FOOTER NOTE */}
      <div className="mt-8 text-center">
        <p className="text-white/20 text-[9px] font-black uppercase tracking-[0.3em]">
          Internal MindZed CRM System • Entry ID: {client.id}
        </p>
      </div>
    </div>
  );
}