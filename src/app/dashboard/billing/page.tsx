import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { getAllInvoices } from "@/actions/billing/invoice.actions";
import { getAgencySettings } from "@/actions/billing/settings.actions";
import InvoiceSummaryCards from "./components/InvoiceSummaryCards";
import InvoiceTable from "./components/InvoiceTable";
import BillingHeaderActions from "./components/BillingHeaderActions";

export default async function BillingDashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    redirect("/dashboard");
  }

  const invoices = await getAllInvoices();
  const settings = await getAgencySettings();

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-transparent selection:bg-red-500/30">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-6">
        <div>
          <h1 className="inline-flex gap-3 text-5xl md:text-6xl font-black uppercase tracking-tighter items-center">
            Billing <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Dashboard</span>
            <span className="text-2xl text-white/30 ml-2 font-bold tracking-widest">({invoices.length})</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Financial Operations & Invoicing
          </p>
        </div>

        <BillingHeaderActions initialSettings={settings} />
      </div>

      <InvoiceSummaryCards invoices={invoices} />
      <InvoiceTable invoices={invoices} />
    </div>
  );
}
