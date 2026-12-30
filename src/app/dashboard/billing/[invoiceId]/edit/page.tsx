import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import { getInvoiceById, getAvailableTasksForInvoice } from "@/actions/billing/invoice.actions";
import EditInvoiceClient from "../../components/EditInvoiceClient";

export default async function EditInvoicePage(props: any) {
  const resolvedParams = await props.params;
  const invoiceId = resolvedParams?.invoiceId;

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    redirect("/dashboard");
  }

  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) notFound();
  if(invoice.status!=="DRAFT") redirect("/dashboard/billing/"+invoice.id);

  const availableTasks = await getAvailableTasksForInvoice(invoice.projectId, invoice.id);

  const origin=(await prisma.agencySettings.findFirst({select:{taxId:true}}))?.taxId?.slice(0,2)??"";
  return (
    <div className="w-full px-6 py-6 min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16 text-white bg-transparent selection:bg-red-500/30 flex flex-col items-center">
      <div className="w-full max-w-4xl mb-10 flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/10 pb-6 gap-6">
        <div className="flex flex-col border-l-4 border-red-500 pl-6">
          <h1 className="inline-flex flex-wrap items-center gap-3 md:gap-5 text-4xl md:text-5xl font-black uppercase leading-none tracking-tighter text-white">
            <span>Edit</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              Invoice
            </span>
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-3">
            {invoice.invoiceNumber} • Modify Dispatch Parameters
          </p>
        </div>

        <Link
          href={`/dashboard/billing/${invoice.id}`}
          className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest group pb-1 whitespace-nowrap"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to Invoice
        </Link>
      </div>

      <EditInvoiceClient origin={origin} invoice={invoice} availableTasks={availableTasks} />
    </div>
  );
}
