// src/app/dashboard/clients/page.tsx

import React from "react";
import Link from "next/link";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { ClientStatus, UserRole } from "@prisma/client";
import ClientTableClient from "./components/ClientTableClient";
import ClientToolbarClient from "./components/ClientToolbarClient";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface ClientListPageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
    clientStatus?: string;
    currency?: string;
    archived?: string;
  }>;
}

export default async function ClientListPage({ searchParams }: ClientListPageProps) {
  const session = await auth();
  const userRole = (session?.user as any)?.role as UserRole | undefined;
  const isManagerOrAdmin = userRole === UserRole.ADMIN || userRole === UserRole.MANAGER;

  const { search, clientStatus, currency, archived } = await searchParams;
  const showArchived = archived === "true";

  // Aggregate telemetry metrics
  const [activeCount, archivedCount, allActiveClients, activeProjectsCount, invoiceTotals] =
    await Promise.all([
      prisma.client.count({ where: { isArchived: false } }),
      prisma.client.count({ where: { isArchived: true } }),
      prisma.client.findMany({
        where: { isArchived: false },
        select: { preferredCurrency: true },
      }),
      prisma.project.count({
        where: { isArchived: false, status: "ACTIVE" },
      }),
      prisma.invoice.aggregate({
        where: { status: { not: "CANCELLED" } },
        _sum: { totalAmount: true },
      }),
    ]);

  // Currency breakdown
  const currencyCounts: Record<string, number> = {};
  for (const c of allActiveClients) {
    const cur = c.preferredCurrency || "INR";
    currencyCounts[cur] = (currencyCounts[cur] || 0) + 1;
  }

  const totalLifetimeValue = invoiceTotals._sum.totalAmount || 0;

  // Filtered clients list
  const clients = await prisma.client.findMany({
    where: {
      isArchived: showArchived,
      AND: [
        clientStatus && clientStatus !== "ALL"
          ? { status: clientStatus as ClientStatus }
          : {},
        currency && currency !== "ALL"
          ? { preferredCurrency: currency }
          : {},
        search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { companyName: { contains: search, mode: "insensitive" } },
                { contactEmail: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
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
      industry: true,
      isArchived: true,
      createdAt: true,
      projects: {
        select: {
          id: true,
          name: true,
          status: true,
          isArchived: true,
        },
      },
      invoices: {
        select: {
          totalAmount: true,
          amountPaid: true,
          status: true,
          currency: true,
        },
      },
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
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16">
      {/* Top Command & Title Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 font-body-sm text-[11px] text-text-muted mb-1">
            <span>Workspace</span>
            <span>/</span>
            <span className="text-text-primary font-medium">Clients</span>
          </div>
          <div className="relative inline-block">
            <h1 className="font-display text-[28px] leading-[34px] font-semibold text-text-primary tracking-tight">
              {showArchived ? "Archived Client Accounts" : "Client Accounts"}
            </h1>
            <div className="w-10 h-[3px] bg-primary-container mt-1.5 rounded-full" />
          </div>
          <p className="font-body-md text-xs text-text-secondary mt-1 max-w-2xl">
            Manage enterprise client accounts, contractual billing currencies, and authorized project contacts.
          </p>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <Link
            href={showArchived ? "/dashboard/clients" : "/dashboard/clients?archived=true"}
            className="h-9 px-3.5 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border border-border-subtle"
          >
            <span className="material-symbols-outlined text-[16px]">
              {showArchived ? "group" : "inventory_2"}
            </span>
            <span>
              {showArchived
                ? `Active Clients (${activeCount})`
                : `View Archived (${archivedCount})`}
            </span>
          </Link>

          {isManagerOrAdmin && (
            <Link
              href="/dashboard/clients/new"
              className="h-9 px-4 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm shadow-action-red/20"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>New Client</span>
            </Link>
          )}
        </div>
      </div>

      {/* Summary Metric Strip */}
      <div className="w-full bg-surface-card rounded-xl overflow-hidden border border-border-subtle shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border-subtle">
        {/* Metric 1: Total Active Clients */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Total Active Clients
            </span>
            <span className="material-symbols-outlined text-[18px] text-text-muted">domain</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-display text-[28px] leading-none text-text-primary font-semibold">
              {activeCount}
            </span>
            <span className="font-body-sm text-[11px] text-status-success font-medium flex items-center">
              <span className="material-symbols-outlined text-[13px]">arrow_upward</span>
              Active
            </span>
          </div>
          <span className="font-body-sm text-[11px] text-text-muted mt-1.5">
            Registered enterprise accounts
          </span>
        </div>

        {/* Metric 2: Preferred Currencies */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Preferred Currencies
            </span>
            <span className="material-symbols-outlined text-[18px] text-text-muted">currency_exchange</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            {Object.keys(currencyCounts).length > 0 ? (
              Object.entries(currencyCounts).map(([curr, count]) => (
                <span
                  key={curr}
                  className="px-2 py-0.5 rounded bg-surface-elevated text-text-primary font-data-mono text-[11px] border border-border-subtle"
                >
                  {count} {curr}
                </span>
              ))
            ) : (
              <span className="px-2 py-0.5 rounded bg-surface-elevated text-text-muted font-data-mono text-[11px]">
                INR Default
              </span>
            )}
          </div>
          <span className="font-body-sm text-[11px] text-text-muted mt-1.5">
            Multi-currency billing ready
          </span>
        </div>

        {/* Metric 3: Active Engagements */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Active Engagements
            </span>
            <span className="material-symbols-outlined text-[18px] text-text-muted">layers</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-display text-[28px] leading-none text-text-primary font-semibold">
              {activeProjectsCount}
            </span>
            <span className="font-body-sm text-[11px] text-text-secondary">
              Active Projects
            </span>
          </div>
          <div className="w-full bg-surface-panel h-1.5 rounded-full mt-2 overflow-hidden border border-border-subtle">
            <div
              className="bg-primary-container h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, Math.max(10, activeProjectsCount * 5))}%`,
              }}
            />
          </div>
        </div>

        {/* Metric 4: Total Lifetime Value */}
        <div className="p-4 flex flex-col justify-between bg-surface-card hover:bg-surface-elevated/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold">
              Total Lifetime Value
            </span>
            <span className="material-symbols-outlined text-[18px] text-text-muted">account_balance</span>
          </div>
          <div className="mt-2.5 flex flex-col">
            <span className="font-display text-[22px] leading-tight text-text-primary font-semibold tracking-tight">
              <CurrencyValue value={totalLifetimeValue} currency="INR" />
            </span>
            <span className="font-data-mono text-[10px] text-text-muted mt-0.5">
              Reconciled across all invoices
            </span>
          </div>
          <span className="font-body-sm text-[11px] text-status-success mt-1.5 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            Zero permanent hard deletes
          </span>
        </div>
      </div>

      {/* Operational Filter Toolbar */}
      <ClientToolbarClient
        activeCount={activeCount}
        archivedCount={archivedCount}
        isArchivedView={showArchived}
      />

      {/* Primary Client Table */}
      <div className="w-full bg-surface-panel rounded-xl overflow-hidden border border-border-subtle shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="h-10 bg-surface-card/80 font-body-sm text-[11px] uppercase tracking-wider text-text-muted border-b border-border-subtle select-none">
                <th className="px-4 font-semibold">Client &amp; Contact</th>
                <th className="px-4 font-semibold">Company &amp; Industry</th>
                <th className="px-4 font-semibold">Currency</th>
                <th className="px-4 font-semibold text-center">Active Projects</th>
                <th className="px-4 font-semibold text-right">Lifetime Billed</th>
                <th className="px-4 font-semibold">Status</th>
                <th className="px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <ClientTableClient
              clients={sortedClients as any}
              isManagerOrAdmin={isManagerOrAdmin}
            />
          </table>
        </div>
      </div>
    </div>
  );
}
