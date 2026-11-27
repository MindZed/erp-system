"use client";

import React from "react";
import Link from "next/link";
import { ClientStatus } from "@prisma/client";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface ClientTableItem {
  id: string;
  name: string;
  companyName: string | null;
  contactEmail: string | null;
  phone: string | null;
  status: ClientStatus;
  preferredCurrency: string;
  industry: string | null;
  isArchived: boolean;
  createdAt: Date;
  projects?: Array<{
    id: string;
    name: string;
    status: string;
    isArchived: boolean;
  }>;
  invoices?: Array<{
    totalAmount: number;
    amountPaid: number;
    status: string;
    currency?: string;
  }>;
}

interface ClientTableClientProps {
  clients: ClientTableItem[];
  isManagerOrAdmin: boolean;
}

export default function ClientTableClient({ clients, isManagerOrAdmin }: ClientTableClientProps) {
  if (clients.length === 0) {
    return (
      <tbody>
        <tr>
          <td colSpan={7} className="px-6 py-20 text-center">
            <div className="flex flex-col items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[36px] text-text-muted">group_off</span>
              <p className="text-sm font-medium text-text-primary">No clients found</p>
              <p className="text-xs text-text-muted">No client records match your active search filters.</p>
            </div>
          </td>
        </tr>
      </tbody>
    );
  }

  const getInitials = (name?: string | null) => {
    if (!name) return "MZ";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const getStatusBadge = (status: ClientStatus) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-success/10 text-status-success border border-status-success/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            Active
          </span>
        );
      case "ON_HOLD":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-warning/10 text-status-warning border border-status-warning/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-warning" />
            On Hold
          </span>
        );
      case "INACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-muted border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
            Inactive
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-secondary">
            {status}
          </span>
        );
    }
  };

  return (
    <tbody className="divide-y divide-white/[0.04] text-[13px] font-body-md text-text-secondary">
      {clients.map((client) => {
        const activeProjects = (client.projects || []).filter(
          (p) => !p.isArchived && p.status === "ACTIVE"
        ).length;
        const totalProjects = (client.projects || []).filter((p) => !p.isArchived).length;
        const lifetimeBilled = (client.invoices || []).reduce(
          (sum, inv) => (inv.status !== "CANCELLED" ? sum + inv.totalAmount : sum),
          0
        );

        return (
          <tr
            key={client.id}
            className="h-[56px] hover:bg-surface-card/60 transition-colors group cursor-pointer"
          >
            {/* Client & Contact */}
            <td className="px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center font-semibold text-primary font-headline-sm text-xs shrink-0 border border-border-subtle">
                  {getInitials(client.name)}
                </div>
                <div className="flex flex-col min-w-0">
                  <Link
                    href={`/dashboard/clients/${client.id}`}
                    className="font-headline-sm text-headline-sm text-text-primary group-hover:text-action-red transition-colors truncate"
                  >
                    {client.name}
                  </Link>
                  <span className="font-body-sm text-[11px] text-text-muted truncate">
                    {client.contactEmail || client.phone || "No contact info"}
                  </span>
                </div>
              </div>
            </td>

            {/* Company & Industry */}
            <td className="px-4 py-2.5">
              <div className="flex flex-col min-w-0">
                <span className="text-text-primary font-medium text-xs truncate">
                  {client.companyName || "Independent"}
                </span>
                <span className="text-text-muted text-[11px] truncate">
                  {client.industry || "General Enterprise"}
                </span>
              </div>
            </td>

            {/* Preferred Currency */}
            <td className="px-4 py-2.5 whitespace-nowrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-elevated text-primary font-data-mono text-[11px] font-medium border border-border-subtle">
                {client.preferredCurrency || "INR"}
              </span>
            </td>

            {/* Active Projects */}
            <td className="px-4 py-2.5 text-center whitespace-nowrap">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface-card text-text-primary font-data-mono text-xs font-medium border border-border-subtle">
                {activeProjects || totalProjects || 0}
              </span>
            </td>

            {/* Lifetime Billed */}
            <td className="px-4 py-2.5 text-right font-data-mono whitespace-nowrap">
              <div className="flex flex-col items-end leading-tight">
                <span className="text-text-primary font-medium text-[12px]">
                  <CurrencyValue
                    value={lifetimeBilled}
                    currency={client.preferredCurrency || "INR"}
                  />
                </span>
                <span className="text-[10px] text-text-muted">Reconciled</span>
              </div>
            </td>

            {/* Status */}
            <td className="px-4 py-2.5 whitespace-nowrap">
              {getStatusBadge(client.status)}
            </td>

            {/* Actions */}
            <td className="px-4 py-2.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
              <div className="inline-flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                <Link
                  href={`/dashboard/clients/${client.id}`}
                  title="View Client Details"
                  className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">visibility</span>
                </Link>

                {isManagerOrAdmin && (
                  <>
                    <Link
                      href={`/dashboard/clients/${client.id}/edit`}
                      title="Edit Client"
                      className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-elevated transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </Link>

                    <DeleteTargetButton
                      target="client"
                      targetId={client.id}
                      targetName={client.name}
                      className="p-1 rounded text-text-muted hover:text-status-danger hover:bg-surface-elevated transition-colors"
                    />
                  </>
                )}
              </div>
            </td>
          </tr>
        );
      })}
    </tbody>
  );
}
