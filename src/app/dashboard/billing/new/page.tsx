import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import Link from "next/link";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import InvoiceWizardClient from "../components/InvoiceWizardClient";

export default async function NewInvoicePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    redirect("/dashboard");
  }

  // Fetch projects that are active and have a client
  const projects = await prisma.project.findMany({
    where: { isArchived: false },
    select: {
      id: true,
      name: true,
      currency: true, budgetAmount: true, quoteDiscount: true,
      invoices: { where: { status: { not: "CANCELLED" } }, select: { id: true }, take: 1 },
      client: {
        select: {
          id: true,
          name: true,
          preferredCurrency: true, gstId:true, address: true,
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  const origin=(await prisma.agencySettings.findFirst({select:{taxId:true}}))?.taxId?.slice(0,2)??"";
  return (
    <div className="w-full px-6 py-6 min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16 text-white bg-transparent selection:bg-red-500/30 flex flex-col items-center">
      <div className="w-full max-w-4xl mb-10 flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/10 pb-6 gap-6">
        <div className="flex flex-col border-l-4 border-red-500 pl-6">
          <h1 className="inline-flex flex-wrap items-center gap-3 md:gap-5 text-4xl md:text-5xl font-black uppercase leading-none tracking-tighter text-white">
            <span>Create</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              Invoice
            </span>
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-3">
            Financial Dispatch Initialization
          </p>
        </div>

        <Link
          href="/dashboard/billing"
          className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest group pb-1 whitespace-nowrap"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to Billing
        </Link>
      </div>

      <InvoiceWizardClient origin={origin} projects={projects} />
    </div>
  );
}
