import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCompanyExpenses, getExpenseAndRenewalMetrics } from "@/actions/billing/expense.actions";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import ExpensesClient from "../components/ExpensesClient";

export default async function ExpensesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    redirect("/dashboard");
  }

  const [expenses, metrics] = await Promise.all([
    getCompanyExpenses(false),
    getExpenseAndRenewalMetrics(),
  ]);

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-transparent selection:bg-red-500/30">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-10 gap-6 border-b border-white/10 pb-8">
        <div>
          <Link
            href="/dashboard/billing"
            className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest mb-4 group w-fit"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            Back to Billing
          </Link>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter">
            Expense <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">Ledger</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Multi-Currency Subscriptions, VPNs, Blobs, Domains &amp; Operational Overhead
          </p>
        </div>
      </div>

      <ExpensesClient initialExpenses={expenses} metrics={metrics} />
    </div>
  );
}
