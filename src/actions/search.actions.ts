"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { formatCurrency } from "@/lib/currency";

export interface GlobalSearchResult {
  id: string;
  category: "Client" | "Project" | "Task" | "Invoice" | "Lead" | "Expense";
  title: string;
  subtitle: string;
  href: string;
}

export async function globalErpSearch(rawQuery: string): Promise<GlobalSearchResult[]> {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  if (!user?.id || !user.role) {
    return [];
  }

  const query = rawQuery.trim();
  if (query.length < 2) {
    return [];
  }

  const isManagerOrAdmin =
    user.role === UserRole.ADMIN || user.role === UserRole.MANAGER;
  const isAdmin = user.role === UserRole.ADMIN;

  const [projects, tasks, clients, invoices, leads, expenses] = await Promise.all([
    prisma.project.findMany({
      where: {
        isArchived: false,
        name: { contains: query, mode: "insensitive" },
        ...(isManagerOrAdmin
          ? {}
          : {
              tasks: {
                some: {
                  isArchived: false,
                  members: { some: { userId: user.id } },
                },
              },
            }),
      },
      select: {
        id: true,
        name: true,
        status: true,
        client: { select: { name: true } },
      },
      take: 5,
    }),
    prisma.task.findMany({
      where: {
        isArchived: false,
        name: { contains: query, mode: "insensitive" },
        ...(isManagerOrAdmin ? {} : { members: { some: { userId: user.id } } }),
      },
      select: {
        id: true,
        name: true,
        status: true,
        projectId: true,
        project: { select: { name: true } },
      },
      take: 5,
    }),
    isManagerOrAdmin
      ? prisma.client.findMany({
          where: {
            isArchived: false,
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { companyName: { contains: query, mode: "insensitive" } },
              { contactEmail: { contains: query, mode: "insensitive" } },
            ],
          },
          select: {
            id: true,
            name: true,
            companyName: true,
            preferredCurrency: true,
          },
          take: 5,
        })
      : Promise.resolve([]),
    isManagerOrAdmin
      ? prisma.invoice.findMany({
          where: {
            status: { not: "CANCELLED" },
            OR: [
              { invoiceNumber: { contains: query, mode: "insensitive" } },
              { client: { name: { contains: query, mode: "insensitive" } } },
            ],
          },
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            totalAmount: true,
            currency: true,
            client: { select: { name: true } },
          },
          take: 5,
        })
      : Promise.resolve([]),
    isManagerOrAdmin
      ? prisma.lead.findMany({
          where: {
            status: { not: "ARCHIVED" },
            OR: [
              { firstName: { contains: query, mode: "insensitive" } },
              { lastName: { contains: query, mode: "insensitive" } },
              { companyName: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
            ],
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            companyName: true,
            status: true,
          },
          take: 5,
        })
      : Promise.resolve([]),
    isAdmin
      ? prisma.companyExpense.findMany({
          where: {
            isArchived: false,
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { vendor: { contains: query, mode: "insensitive" } },
            ],
          },
          select: {
            id: true,
            title: true,
            vendor: true,
            amount: true,
            currency: true,
          },
          take: 4,
        })
      : Promise.resolve([]),
  ]);

  const results: GlobalSearchResult[] = [];

  for (const c of clients) {
    results.push({
      id: `client-${c.id}`,
      category: "Client",
      title: c.name,
      subtitle: [c.companyName, c.preferredCurrency].filter(Boolean).join(" • ") || "Corporate Account",
      href: `/dashboard/clients/${c.id}`,
    });
  }

  for (const p of projects) {
    results.push({
      id: `project-${p.id}`,
      category: "Project",
      title: p.name,
      subtitle: `${p.client.name} • ${p.status.replace("_", " ")}`,
      href: `/dashboard/projects/${p.id}`,
    });
  }

  for (const t of tasks) {
    results.push({
      id: `task-${t.id}`,
      category: "Task",
      title: t.name,
      subtitle: `${t.project.name} • ${t.status.replace("_", " ")}`,
      href: `/dashboard/projects/${t.projectId}/${t.id}`,
    });
  }

  for (const inv of invoices) {
    results.push({
      id: `invoice-${inv.id}`,
      category: "Invoice",
      title: inv.invoiceNumber,
      subtitle: `${inv.client.name} • ${formatCurrency(inv.totalAmount, inv.currency)} (${inv.status})`,
      href: `/dashboard/billing/${inv.id}`,
    });
  }

  for (const l of leads) {
    results.push({
      id: `lead-${l.id}`,
      category: "Lead",
      title: `${l.firstName} ${l.lastName || ""}`.trim(),
      subtitle: `${l.companyName || "Individual"} • ${l.status}`,
      href: `/dashboard/leads/${l.id}`,
    });
  }

  for (const ex of expenses) {
    results.push({
      id: `expense-${ex.id}`,
      category: "Expense",
      title: ex.title,
      subtitle: `${ex.vendor || "Internal"} • ${formatCurrency(ex.amount, ex.currency)}`,
      href: `/dashboard/billing/expenses`,
    });
  }

  return results;
}
