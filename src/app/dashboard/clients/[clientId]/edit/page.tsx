import prisma from "@/lib/prisma";
import Link from "next/link";
import EditClientForm from "../../components/EditClientForm";
import { notFound } from "next/navigation";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";

interface PageProps {
  params: Promise<{ clientId: string }>;
}

/**
 * EDIT CLIENT PAGE (QUICK EDIT)
 * Next.js 15 Build-Safe & MindZed Aesthetic 
 */
export default async function EditClientPage({ params }: PageProps) {
  
  // 1. Await params for Next.js 15 compatibility
  const { clientId } = await params;

  // 2. Fetch the specific client's data including the new companyName field
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: {
      id: true,
      name: true,        // The Person
      companyName: true, // The Business
      contactEmail: true,
      phone: true,
      status: true,
    },
  });

  // 3. Handle case where client is not found
  if (!client) {
    notFound(); // Using Next.js notFound() for better DX
  }

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center">
      {/* HEADER AREA */}
      <div className="w-full max-w-2xl mb-8">

        <div className="flex justify-between items-end">
          <div>
            <h1 className="inline-flex gap-2 text-3xl font-black uppercase tracking-wide">
              Modify <span className="text-primaryRed">Client</span>
            </h1>
            <p className="text-zGrey-3 text-[12px] font-black uppercase tracking-widest mt-1">
              Editing: <span className="text-white">{client.name}</span> 
            </p>
            <p className="text-zGrey-3 text-[14px] font-black uppercase tracking-widest mt-1">
              {client.companyName && <span className="text-primaryRed"> @ {client.companyName}</span>}
            </p>
          </div>
          <Link
          href="/dashboard/clients"
          className="flex items-center gap-1 text-zGrey-3 hover:text-primaryRed transition-all text-xs font-bold uppercase tracking-widest mb-6 w-fit group"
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
        <p className="text-white text-[10px] font-black uppercase tracking-[0.2em] opacity-60">
          Internal MindZed CRM System • Entry ID: {client.id}
        </p>
      </div>
    </div>
  );
}