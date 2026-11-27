"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InvoiceStatus } from "@prisma/client";
import { deleteInvoice } from "@/actions/billing/invoice.actions";
import toast from "react-hot-toast";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";
import CurrencyValue from "@/app/components/ui/CurrencyValue";

interface InvoiceTableProps {
  invoices: any[];
}

export default function InvoiceTable({ invoices }: InvoiceTableProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [currencyFilter, setCurrencyFilter] = useState<string>("ALL");
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<{ id: string; invoiceNumber: string } | null>(null);

  const counts = useMemo(() => {
    const res = {
      ALL: invoices.length,
      PAID: 0,
      SENT: 0,
      OVERDUE: 0,
      CANCELLED: 0,
    };
    invoices.forEach((inv) => {
      if (inv.status === InvoiceStatus.PAID) res.PAID++;
      else if (inv.status === InvoiceStatus.SENT || inv.status === InvoiceStatus.PARTIALLY_PAID) res.SENT++;
      else if (inv.status === InvoiceStatus.OVERDUE) res.OVERDUE++;
      else if (inv.status === InvoiceStatus.CANCELLED) res.CANCELLED++;
    });
    return res;
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      // Status filter
      if (statusFilter !== "ALL") {
        if (statusFilter === "PAID" && inv.status !== InvoiceStatus.PAID) return false;
        if (statusFilter === "SENT" && inv.status !== InvoiceStatus.SENT && inv.status !== InvoiceStatus.PARTIALLY_PAID) return false;
        if (statusFilter === "OVERDUE" && inv.status !== InvoiceStatus.OVERDUE) return false;
        if (statusFilter === "CANCELLED" && inv.status !== InvoiceStatus.CANCELLED) return false;
      }

      // Currency filter
      if (currencyFilter !== "ALL") {
        if ((inv.currency || "INR") !== currencyFilter) return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const num = (inv.invoiceNumber || "").toLowerCase();
        const client = (inv.client?.name || "").toLowerCase();
        const proj = (inv.project?.name || "").toLowerCase();
        if (!num.includes(query) && !client.includes(query) && !proj.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [invoices, statusFilter, currencyFilter, searchTerm]);

  const handleConfirmVoid = async () => {
    if (!voidTarget) return;
    setVoidingId(voidTarget.id);
    try {
      const res = await deleteInvoice(voidTarget.id, "Voided from Billing Registry");
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to void invoice.");
    } finally {
      setVoidingId(null);
      setVoidTarget(null);
    }
  };

  const getStatusBadge = (status: InvoiceStatus) => {
    switch (status) {
      case InvoiceStatus.PAID:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-success/10 text-status-success border border-status-success/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            Paid
          </span>
        );
      case InvoiceStatus.SENT:
      case InvoiceStatus.PARTIALLY_PAID:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-info/10 text-status-info border border-status-info/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-info" />
            {status === InvoiceStatus.PARTIALLY_PAID ? "Partially Paid" : "Sent"}
          </span>
        );
      case InvoiceStatus.OVERDUE:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-danger/10 text-status-danger border border-status-danger/20">
            <span className="w-1.5 h-1.5 rounded-full bg-status-danger" />
            Overdue
          </span>
        );
      case InvoiceStatus.CANCELLED:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-muted border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
            Voided
          </span>
        );
      case InvoiceStatus.DRAFT:
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-secondary border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-text-secondary" />
            Draft
          </span>
        );
    }
  };

  const formatDate = (dateVal: string | Date | null | undefined) => {
    if (!dateVal) return "—";
    const d = new Date(dateVal);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="bg-surface-panel rounded-xl shadow-lg border border-border-subtle overflow-hidden flex flex-col">
      {/* Toolbar & Filter System */}
      <div className="p-3 bg-surface-card border-b border-border-subtle flex flex-col gap-3">
        {/* Search and Status Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full lg:w-96">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by invoice #, client, project..."
              className="w-full h-[38px] pl-9 pr-3 rounded-lg bg-surface-panel text-text-primary placeholder:text-text-muted font-body-md text-xs border border-border-subtle focus:border-border-accent focus:outline-none transition-all"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1 bg-surface-panel p-1 rounded-lg border border-border-subtle overflow-x-auto">
            {[
              { id: "ALL", label: "All", count: counts.ALL },
              { id: "PAID", label: "Paid", count: counts.PAID },
              { id: "SENT", label: "Sent / Pending", count: counts.SENT },
              { id: "OVERDUE", label: "Overdue", count: counts.OVERDUE, isDanger: true },
              { id: "CANCELLED", label: "Voided", count: counts.CANCELLED },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 rounded text-xs transition-all whitespace-nowrap ${
                    active
                      ? "bg-surface-elevated text-text-primary font-semibold shadow-sm"
                      : "text-text-muted hover:text-text-secondary"
                  }`}
                >
                  {tab.label}{" "}
                  <span
                    className={`ml-1 font-data-mono text-[11px] ${
                      tab.isDanger && tab.count > 0 ? "text-status-danger" : "text-text-muted"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Currency Filter Row */}
        <div className="flex items-center gap-2 pt-0.5 overflow-x-auto">
          <span className="font-body-sm text-[11px] uppercase tracking-wider text-text-muted font-semibold mr-1">
            Currency:
          </span>
          <div className="flex items-center bg-surface-panel rounded-lg border border-border-subtle p-0.5">
            {["ALL", "INR", "USD", "EUR", "GBP"].map((curr) => {
              const active = currencyFilter === curr;
              return (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrencyFilter(curr)}
                  className={`px-2.5 py-1 text-xs font-data-mono rounded transition-colors ${
                    active
                      ? "bg-surface-elevated text-text-primary font-semibold"
                      : "text-text-muted hover:text-text-secondary"
                  }`}
                >
                  {curr}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* High-Density Ledger Table */}
      <div className="overflow-x-auto w-full">
        <table className="w-full text-left font-body-sm text-xs border-collapse whitespace-nowrap">
          <thead className="bg-surface-elevated text-text-muted font-body-sm text-[11px] uppercase tracking-wider h-10 select-none border-b border-border-subtle">
            <tr>
              <th className="px-4 font-semibold text-text-secondary">INVOICE ID</th>
              <th className="px-4 font-semibold text-text-secondary">CLIENT &amp; PROJECT</th>
              <th className="px-4 font-semibold text-text-secondary">ISSUE DATE</th>
              <th className="px-4 font-semibold text-text-secondary">DUE DATE</th>
              <th className="px-4 font-semibold text-text-secondary text-right">NATIVE AMOUNT</th>
              <th className="px-4 font-semibold text-text-secondary">TAX REGIME</th>
              <th className="px-4 font-semibold text-text-secondary text-right">INR BASE AMOUNT</th>
              <th className="px-4 font-semibold text-text-secondary">STATUS</th>
              <th className="px-4 font-semibold text-text-secondary text-center">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04] text-text-secondary">
            {filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-16 text-center text-text-muted">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-[32px] text-text-muted">receipt_long</span>
                    <p className="text-xs font-medium text-text-primary">No invoices match your active filters.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredInvoices.map((inv) => {
                const nativeCurrency = inv.currency || "INR";
                const baseInrAmount =
                  inv.baseTotalAmount ?? inv.totalAmount * (inv.exchangeRateToBase || 1);

                return (
                  <tr
                    key={inv.id}
                    className="bg-surface-panel hover:bg-surface-card transition-colors group cursor-pointer"
                  >
                    {/* Invoice ID */}
                    <td className="px-4 py-3 font-data-mono text-primary font-semibold">
                      <Link
                        href={`/dashboard/billing/${inv.id}`}
                        className="hover:text-action-red transition-colors inline-flex items-center gap-1"
                      >
                        <span>{inv.invoiceNumber}</span>
                        <span className="material-symbols-outlined text-[13px] opacity-0 group-hover:opacity-100 transition-opacity">
                          open_in_new
                        </span>
                      </Link>
                    </td>

                    {/* Client & Project */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col min-w-0 max-w-[220px]">
                        <span className="font-headline-sm text-text-primary leading-tight truncate">
                          {inv.client?.name || "Independent"}
                        </span>
                        <span className="font-body-sm text-[11px] text-text-muted truncate">
                          {inv.project?.name || "General Engagement"}
                        </span>
                      </div>
                    </td>

                    {/* Issue Date */}
                    <td className="px-4 py-3 font-data-mono text-[11px] text-text-secondary">
                      {formatDate(inv.issueDate)}
                    </td>

                    {/* Due Date */}
                    <td className="px-4 py-3 font-data-mono text-[11px] text-text-secondary">
                      {formatDate(inv.dueDate)}
                    </td>

                    {/* Native Amount */}
                    <td className="px-4 py-3 font-data-mono text-right text-text-primary font-medium">
                      <CurrencyValue value={inv.totalAmount} currency={nativeCurrency} />
                      <span className="text-text-muted text-[10px] ml-1">{nativeCurrency}</span>
                    </td>

                    {/* Tax Regime */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-elevated text-text-muted font-data-mono text-[11px] border border-border-subtle">
                        {inv.taxRate && inv.taxRate > 0 ? `GST ${inv.taxRate}%` : "LUT 0% Export"}
                      </span>
                    </td>

                    {/* INR Base Amount */}
                    <td className="px-4 py-3 font-data-mono text-right text-text-secondary font-medium">
                      <CurrencyValue value={baseInrAmount} currency="INR" />
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {getStatusBadge(inv.status)}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <Link
                          href={`/dashboard/billing/${inv.id}`}
                          title="View Invoice Sheet"
                          className="px-2.5 py-1 bg-surface-elevated hover:bg-surface-card text-text-secondary hover:text-text-primary text-[11px] font-medium rounded border border-border-subtle transition-colors"
                        >
                          View Sheet
                        </Link>

                        {inv.status !== InvoiceStatus.CANCELLED && (
                          <button
                            type="button"
                            onClick={() => setVoidTarget({ id: inv.id, invoiceNumber: inv.invoiceNumber })}
                            disabled={voidingId === inv.id}
                            title="Void Invoice"
                            className="p-1 text-text-muted hover:text-status-danger hover:bg-surface-elevated rounded transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">cancel</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* HeroConfirmModal for Voiding */}
      {voidTarget && (
        <HeroConfirmModal
          isOpen={true}
          title="Void Invoice"
          description={`Are you sure you want to void invoice ${voidTarget.invoiceNumber}? This action is non-destructive (sets status to CANCELLED with audit trail) following the Zero Permanent Hard Deletes Policy.`}
          confirmText="Void Invoice"
          isDanger={true}
          isLoading={voidingId === voidTarget.id}
          onConfirm={handleConfirmVoid}
          onClose={() => setVoidTarget(null)}
        />
      )}
    </div>
  );
}
