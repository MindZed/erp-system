"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, ExpenseCategory, BillingCycle } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { companyExpenseSchema } from "@/lib/validations/schemas";
import { convertCurrencyToBase, parseFxRates, formatCurrency } from "@/lib/currency";
import { invalidateDashboardCache } from "@/lib/perf-cache";

async function checkExpenseAuth() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  const role = (session.user as any).role as UserRole;
  if (role !== UserRole.ADMIN && role !== UserRole.MANAGER) {
    throw new Error("Access Denied: Only Admins and Managers can manage expenses.");
  }
  return { userId: session.user.id, role };
}

export async function getCompanyExpenses(includeArchived = false) {
  await checkExpenseAuth();
  return prisma.companyExpense.findMany({
    where: includeArchived ? {} : { isArchived: false },
    orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
  });
}

export async function createCompanyExpense(input: {
  title: string;
  vendor?: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  exchangeRateToBase?: number;
  billingCycle: BillingCycle;
  expenseDate?: string;
  nextRenewalDate?: string;
  notes?: string;
}) {
  try {
    const { userId, role } = await checkExpenseAuth();

    const parsed = companyExpenseSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message || "Invalid expense data." };
    }

    const data = parsed.data;
    const settings = await prisma.agencySettings.findFirst();
    const fxRates = parseFxRates(settings?.fxRates);
    const { exchangeRateToBase, baseAmount } = convertCurrencyToBase(
      data.amount,
      data.currency,
      fxRates,
      data.exchangeRateToBase
    );

    const expense = await prisma.$transaction(async (tx) => {
      const created = await tx.companyExpense.create({
        data: {
          title: data.title,
          vendor: data.vendor || null,
          category: data.category,
          amount: data.amount,
          currency: data.currency,
          exchangeRateToBase,
          baseAmount,
          billingCycle: data.billingCycle,
          expenseDate: data.expenseDate ? new Date(data.expenseDate) : new Date(),
          nextRenewalDate: data.nextRenewalDate ? new Date(data.nextRenewalDate) : null,
          notes: data.notes || null,
          createdById: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "EXPENSE_CREATE",
          targetId: created.id,
          details: `Recorded ${data.category} expense "${data.title}" (${formatCurrency(data.amount, data.currency)} ≈ ₹${baseAmount.toLocaleString("en-IN")})`,
        },
      });

      return created;
    });

    invalidateDashboardCache();
    revalidatePath("/dashboard/billing/expenses");
    revalidatePath("/dashboard/billing");
    return { success: true, message: "Expense logged successfully.", expense };
  } catch (error: any) {
    console.error("CREATE_EXPENSE_ERROR", error);
    return { success: false, message: error?.message || "Failed to log expense." };
  }
}

export async function archiveCompanyExpense(id: string) {
  try {
    const { userId, role } = await checkExpenseAuth();
    const existing = await prisma.companyExpense.findUnique({ where: { id } });
    if (!existing) return { success: false, message: "Expense not found." };

    await prisma.$transaction([
      prisma.companyExpense.update({
        where: { id },
        data: { isArchived: true, archivedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          userId,
          userRole: role,
          action: "EXPENSE_ARCHIVE",
          targetId: id,
          details: `Archived expense "${existing.title}" (${formatCurrency(existing.amount, existing.currency)}).`,
        },
      }),
    ]);

    invalidateDashboardCache();
    revalidatePath("/dashboard/billing/expenses");
    revalidatePath("/dashboard/billing");
    return { success: true, message: "Expense archived." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to archive expense." };
  }
}

export async function getExpenseAndRenewalMetrics() {
  await checkExpenseAuth();
  const [companyExpenses, projectDeps] = await Promise.all([
    prisma.companyExpense.findMany({ where: { isArchived: false } }),
    prisma.externalDependency.findMany({
      where: { isArchived: false },
      include: { project: { select: { id: true, name: true } } },
    }),
  ]);

  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  let totalMonthlyBurnBaseInr = 0;
  let totalUsdExpenses = 0;
  let totalInrExpenses = 0;

  const upcomingRenewals: Array<{
    id: string;
    name: string;
    provider: string | null;
    amount: number;
    currency: string;
    nextRenewalDate: Date;
    source: "COMPANY" | "PROJECT";
    projectName?: string;
  }> = [];

  for (const exp of companyExpenses) {
    if (exp.currency === "USD") totalUsdExpenses += exp.amount;
    else if (exp.currency === "INR") totalInrExpenses += exp.amount;

    const monthlyFactor =
      exp.billingCycle === "YEARLY"
        ? 1 / 12
        : exp.billingCycle === "QUARTERLY"
          ? 1 / 3
          : 1;
    totalMonthlyBurnBaseInr += exp.baseAmount * monthlyFactor;

    if (exp.nextRenewalDate && new Date(exp.nextRenewalDate).getTime() - now <= thirtyDaysMs) {
      upcomingRenewals.push({
        id: exp.id,
        name: exp.title,
        provider: exp.vendor,
        amount: exp.amount,
        currency: exp.currency,
        nextRenewalDate: exp.nextRenewalDate,
        source: "COMPANY",
      });
    }
  }

  for (const dep of projectDeps) {
    if (dep.currency === "USD") totalUsdExpenses += dep.cost;
    else if (dep.currency === "INR") totalInrExpenses += dep.cost;

    const base = dep.baseCost ?? dep.cost * (dep.exchangeRateToBase || 1);
    const monthlyFactor = dep.billingCycle === "YEARLY" ? 1 / 12 : 1;
    totalMonthlyBurnBaseInr += base * monthlyFactor;

    if (dep.nextRenewalDate && new Date(dep.nextRenewalDate).getTime() - now <= thirtyDaysMs) {
      upcomingRenewals.push({
        id: dep.id,
        name: dep.name,
        provider: dep.provider,
        amount: dep.cost,
        currency: dep.currency,
        nextRenewalDate: dep.nextRenewalDate,
        source: "PROJECT",
        projectName: dep.project?.name,
      });
    }
  }

  upcomingRenewals.sort(
    (a, b) => new Date(a.nextRenewalDate).getTime() - new Date(b.nextRenewalDate).getTime()
  );

  return {
    totalMonthlyBurnBaseInr: Math.round(totalMonthlyBurnBaseInr),
    totalUsdExpenses: Number(totalUsdExpenses.toFixed(2)),
    totalInrExpenses: Number(totalInrExpenses.toFixed(2)),
    companyExpenseCount: companyExpenses.length,
    projectDependencyCount: projectDeps.length,
    upcomingRenewals,
  };
}
