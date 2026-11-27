// src/app/dashboard/billing/[invoiceId]/page.tsx

import React from "react";
import { auth } from "@/auth";
import { UserRole, InvoiceStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { getInvoiceById } from "@/actions/billing/invoice.actions";
import { getAgencySettings } from "@/actions/billing/settings.actions";
import Link from "next/link";
import Image from "next/image";
import InvoiceDetailActions from "../components/InvoiceDetailActions";
import CurrencyValue from "@/app/components/ui/CurrencyValue";
import { formatCurrency } from "@/lib/currency";

export default async function InvoiceDetailPage(props: any) {
  const resolvedParams = await props.params;
  const invoiceId = resolvedParams?.invoiceId;

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    redirect("/dashboard");
  }

  const invoice = await getInvoiceById(invoiceId);
  const settings = await getAgencySettings();

  if (!invoice) {
    return (
      <div className="p-8 text-center text-text-muted">
        <h1 className="text-xl font-display font-semibold mb-2 text-text-primary">Invoice Not Found</h1>
        <Link href="/dashboard/billing" className="text-action-red hover:underline text-xs">
          Return to Invoices Ledger
        </Link>
      </div>
    );
  }

  const currency = invoice.currency || "INR";
  const balanceDue = Math.max(0, invoice.totalAmount - invoice.amountPaid);
  const paymentInstructions =
    currency !== "INR" && settings?.intlBankDetails
      ? settings.intlBankDetails
      : settings?.bankDetails;

  const formatDate = (dateVal: string | Date | null | undefined) => {
    if (!dateVal) return "—";
    const d = new Date(dateVal);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getStatusBadge = (st: InvoiceStatus) => {
    switch (st) {
      case InvoiceStatus.PAID:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-success/15 text-status-success border border-status-success/30 font-data-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success" />
            PAID IN FULL
          </span>
        );
      case InvoiceStatus.SENT:
      case InvoiceStatus.PARTIALLY_PAID:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-info/15 text-status-info border border-status-info/30 font-data-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-status-info" />
            {st === InvoiceStatus.PARTIALLY_PAID ? "PARTIALLY PAID" : "PENDING PAYMENT"}
          </span>
        );
      case InvoiceStatus.OVERDUE:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-status-danger/15 text-status-danger border border-status-danger/30 font-data-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-status-danger" />
            OVERDUE
          </span>
        );
      case InvoiceStatus.CANCELLED:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-muted border border-border-subtle font-data-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
            VOIDED / CANCELLED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-surface-elevated text-text-secondary border border-border-subtle font-data-mono">
            DRAFT
          </span>
        );
    }
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16 print:p-0 print:bg-white print:text-black">
      {/* Top Internal Management Action Bar (Non-printable) */}
      <section className="py-3 mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-border-subtle print:hidden">
        {/* Left Meta Group */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-text-muted font-body-sm text-xs">
            <Link
              href="/dashboard/billing"
              className="inline-flex items-center gap-1 hover:text-text-primary transition-colors text-text-secondary"
            >
              <span className="material-symbols-outlined text-[15px]">arrow_back</span>
              <span>Back to Invoices Ledger</span>
            </Link>
            <span className="text-border-strong">•</span>
            <span>Finance</span>
            <span className="text-border-strong">/</span>
            <span>Ledger Detail</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
            <h1 className="font-display text-2xl font-semibold text-text-primary tracking-tight">
              {invoice.invoiceNumber}
            </h1>
            {getStatusBadge(invoice.status)}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-card border border-border-subtle text-text-secondary font-data-mono text-[11px]">
              <span className="material-symbols-outlined text-[13px] text-text-muted">currency_exchange</span>
              {currency} • {invoice.gstEnabled ? (invoice.taxType === "IGST" ? "IGST 18%" : "CGST+SGST 18%") : "Export LUT 0%"}
            </span>
          </div>
        </div>

        {/* Right Toolbar: Actions */}
        <InvoiceDetailActions
          invoiceId={invoice.id}
          status={invoice.status}
          totalAmount={invoice.totalAmount}
          amountPaid={invoice.amountPaid}
          currency={currency}
        />
      </section>

      {/* Printable Sheet Canvas (Inverted Alabaster) */}
      <div className="w-full flex justify-center px-0 lg:px-4">
        <div
          id="invoiceSheet"
          className="w-full max-w-[920px] bg-surface-inverted text-text-inverted rounded-lg shadow-2xl p-8 sm:p-12 relative border border-black/10 select-text font-body print:shadow-none print:p-0 print:max-w-none print:border-none"
        >
          {/* Top Red Brand Accent Bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-action-red rounded-t-lg print:hidden" />

          {/* Void Banner if Cancelled */}
          {invoice.status === InvoiceStatus.CANCELLED && (
            <div className="mb-6 p-3 bg-red-100 border border-red-300 rounded text-center">
              <span className="font-data-mono text-xs font-bold uppercase tracking-wider text-red-700">
                VOID / CANCELLED INVOICE {invoice.cancelReason ? `• ${invoice.cancelReason}` : ""}
              </span>
            </div>
          )}

          {/* Paper Header Section */}
          <div className="flex flex-col md:flex-row justify-between gap-6 pb-6 border-b border-black/15">
            {/* Brand / Issuer Entity */}
            <div className="flex flex-col max-w-[430px]">
              <div className="flex items-center gap-2 mb-2">
                <Image
                  src="/logos/MindZedLogo.png"
                  alt="MindZed"
                  width={28}
                  height={28}
                  className="rounded object-contain"
                />
                <span className="font-display font-semibold text-base tracking-tight text-text-inverted">
                  {settings?.companyName || "MINDZED TECHNOLOGIES PRIVATE LIMITED"}
                </span>
              </div>
              <p className="font-data-mono text-[11px] leading-relaxed text-black/75">
                <span className="font-semibold text-black">GSTIN:</span> {settings?.taxId || "19AAECM4912K1Z9"} &nbsp;|&nbsp;{" "}
                <span className="font-semibold text-black">CIN:</span> U72900WB2024PTC271890<br />
                <span className="font-semibold text-black">Registered Office:</span> {settings?.address || "MindZed Technologies, India"}<br />
                <span className="font-semibold text-black">Email:</span> billing@mindzed.tech &nbsp;•&nbsp;{" "}
                <span className="font-semibold text-black">Web:</span> mindzed.tech
              </p>
            </div>

            {/* Meta Specification */}
            <div className="flex flex-col items-start md:items-end text-left md:text-right">
              <div className="inline-block bg-black/5 px-2.5 py-1 rounded text-[11px] font-data-mono font-bold tracking-widest text-black/80 uppercase mb-2">
                {currency !== "INR" ? "TAX INVOICE / EXPORT BILL OF SUPPLY" : "TAX INVOICE"}
              </div>
              <div className="font-display text-xl font-bold font-data-mono text-black">
                {invoice.invoiceNumber}
              </div>
              <div className="mt-2 grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-0.5 text-[11px] font-data-mono text-black/80">
                <div><span className="text-black/50">Issue Date:</span> <span className="font-semibold text-black">{formatDate(invoice.issueDate)}</span></div>
                {invoice.dueDate && (
                  <div><span className="text-black/50">Due Date:</span> <span className="font-semibold text-black">{formatDate(invoice.dueDate)}</span></div>
                )}
                <div><span className="text-black/50">Billing Currency:</span> <span className="font-semibold text-black">{currency}</span></div>
              </div>
            </div>
          </div>

          {/* Legal Billed To & Supply Category (2-Column Grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-black/15 text-[12px] leading-relaxed">
            {/* Billed To */}
            <div>
              <span className="block font-body-sm text-[10px] tracking-wider uppercase font-bold text-black/50 mb-1">
                BILLED TO (CLIENT ENTITY)
              </span>
              <div className="font-display text-sm font-semibold text-black">
                {invoice.client?.companyName || invoice.client?.name}
              </div>
              {invoice.client?.companyName && (
                <div className="text-black/80 font-body-sm text-xs mt-0.5">
                  Contact: {invoice.client.name}
                </div>
              )}
              <div className="font-data-mono text-[11px] text-black/80 mt-1">
                {invoice.client?.contactEmail && <div>Email: {invoice.client.contactEmail}</div>}
                {invoice.client?.phone && <div>Phone: {invoice.client.phone}</div>}
                <div className="mt-1 font-semibold text-black">Project: {invoice.project?.name || "General Engagement"}</div>
              </div>
            </div>

            {/* Export & Supply Specifications */}
            <div className="md:pl-6 md:border-l md:border-black/10">
              <span className="block font-body-sm text-[10px] tracking-wider uppercase font-bold text-black/50 mb-1">
                SUPPLY &amp; REGULATORY JURISDICTION
              </span>
              <div className="font-body-md text-xs font-semibold text-black">
                {currency !== "INR"
                  ? "Export of IT / Software Professional Services"
                  : "Domestic IT / Software Development Services"}
              </div>
              <p className="text-black/75 text-[11px] font-body mt-1 leading-normal">
                {currency !== "INR"
                  ? "Supply executed under Letter of Undertaking (LUT) without payment of Integrated Goods and Services Tax (IGST) in accordance with Section 16 of the IGST Act, 2017."
                  : "Taxable supply subject to GST. Inter-state/Intra-state statutory rates applied in accordance with GST Rules."}
              </p>
              <div className="mt-2 bg-white/70 p-2 rounded border border-black/10 font-data-mono text-[11px] text-black/90">
                <span className="font-bold text-black">LUT ARN / HSN:</span> HSN/SAC 998314<br />
                <span className="font-bold text-black">Place of Supply:</span> {currency !== "INR" ? "Outside India (Cross-Border Export)" : "India"}
              </div>
            </div>
          </div>

          {/* Line Items Ledger Table */}
          <div className="py-6 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-black/30 font-body-sm text-[10px] uppercase tracking-wider text-black/60 font-semibold">
                  <th className="py-2 pr-2 text-center w-8">#</th>
                  <th className="py-2 px-3">Description &amp; Scope Deliverables</th>
                  <th className="py-2 px-3 text-center">HSN/SAC</th>
                  <th className="py-2 px-3 text-right">Qty</th>
                  <th className="py-2 px-3 text-right">Rate</th>
                  <th className="py-2 pl-3 text-right">Total ({currency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10 text-xs font-body">
                {invoice.tasks && invoice.tasks.map((task: any, idx: number) => (
                  <tr key={task.id} className="align-top">
                    <td className="py-3 pr-2 text-center font-data-mono text-black/50">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-black">{task.name}</div>
                      {task.description && (
                        <div className="text-[11px] text-black/70 mt-0.5 line-clamp-2">{task.description}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center font-data-mono text-[11px] text-black/70">998314</td>
                    <td className="py-3 px-3 text-right font-data-mono">1.00</td>
                    <td className="py-3 px-3 text-right font-data-mono">{formatCurrency(task.price, currency)}</td>
                    <td className="py-3 pl-3 text-right font-data-mono font-semibold text-black">{formatCurrency(task.price, currency)}</td>
                  </tr>
                ))}

                {invoice.lineItems && invoice.lineItems.map((item: any, idx: number) => (
                  <tr key={item.id} className="align-top">
                    <td className="py-3 pr-2 text-center font-data-mono text-black/50">
                      {(invoice.tasks?.length || 0) + idx + 1}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-black">{item.description}</div>
                    </td>
                    <td className="py-3 px-3 text-center font-data-mono text-[11px] text-black/70">998314</td>
                    <td className="py-3 px-3 text-right font-data-mono">{item.quantity || 1}</td>
                    <td className="py-3 px-3 text-right font-data-mono">{formatCurrency(item.unitPrice, currency)}</td>
                    <td className="py-3 pl-3 text-right font-data-mono font-semibold text-black">{formatCurrency(item.amount, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Calculation Ledger (2 Columns: Wire Details + Calculation Totals) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 pb-8 border-t border-black/15">
            {/* Left: Remittance Instructions */}
            <div className="flex flex-col justify-between">
              <div>
                <span className="block font-body-sm text-[10px] tracking-wider uppercase font-bold text-black/50 mb-2">
                  SETTLEMENT &amp; REMITTANCE INSTRUCTIONS
                </span>
                <div className="bg-white/80 p-3.5 rounded border border-black/10 text-xs font-data-mono text-black/85 space-y-1">
                  {paymentInstructions ? (
                    <div className="whitespace-pre-wrap">{paymentInstructions}</div>
                  ) : (
                    <div>
                      <div><span className="text-black/50">Beneficiary:</span> MindZed Technologies Pvt Ltd</div>
                      <div><span className="text-black/50">Account No:</span> 003805012345</div>
                      <div><span className="text-black/50">IFSC Code:</span> HDFC0000038</div>
                      <div><span className="text-black/50">Swift Code:</span> HDFCINBBXXX</div>
                    </div>
                  )}
                </div>
              </div>

              {invoice.notes && (
                <div className="mt-4 text-[11px] text-black/70 italic">
                  Notes: {invoice.notes}
                </div>
              )}
            </div>

            {/* Right: Calculations */}
            <div className="flex flex-col gap-2 font-data-mono text-xs">
              <div className="flex justify-between text-black/80">
                <span>Subtotal (Net):</span>
                <span>{formatCurrency(invoice.subtotal, currency)}</span>
              </div>

              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-status-success font-medium">
                  <span>Discount:</span>
                  <span>-{formatCurrency(invoice.discountAmount, currency)}</span>
                </div>
              )}

              {invoice.gstEnabled && invoice.taxType === "IGST" && (
                <div className="flex justify-between text-black/80">
                  <span>IGST ({invoice.igstRate}%):</span>
                  <span>{formatCurrency(invoice.igstAmount, currency)}</span>
                </div>
              )}

              {invoice.gstEnabled && invoice.taxType !== "IGST" && (
                <>
                  <div className="flex justify-between text-black/80">
                    <span>CGST ({invoice.cgstRate}%):</span>
                    <span>{formatCurrency(invoice.cgstAmount, currency)}</span>
                  </div>
                  <div className="flex justify-between text-black/80">
                    <span>SGST ({invoice.sgstRate}%):</span>
                    <span>{formatCurrency(invoice.sgstAmount, currency)}</span>
                  </div>
                </>
              )}

              {!invoice.gstEnabled && (
                <div className="flex justify-between text-black/60 text-[11px]">
                  <span>Tax (LUT Zero-Rated 0%):</span>
                  <span>{formatCurrency(0, currency)}</span>
                </div>
              )}

              <div className="flex justify-between font-bold text-base text-black border-t-2 border-black pt-2 mt-1">
                <span className="font-display tracking-tight">TOTAL AMOUNT:</span>
                <span>{formatCurrency(invoice.totalAmount, currency)}</span>
              </div>

              {invoice.amountPaid > 0 && (
                <div className="flex justify-between text-status-success font-medium pt-1">
                  <span>Amount Paid:</span>
                  <span>-{formatCurrency(invoice.amountPaid, currency)}</span>
                </div>
              )}

              <div className="flex justify-between font-bold text-base text-action-red border-t border-black/20 pt-2">
                <span className="font-display tracking-tight">BALANCE DUE:</span>
                <span>{formatCurrency(balanceDue, currency)}</span>
              </div>
            </div>
          </div>

          {/* Stamp & Authorized Signatory Footer */}
          <div className="pt-6 border-t border-black/15 flex flex-col sm:flex-row justify-between items-end gap-6">
            <div className="text-[11px] text-black/60 max-w-sm">
              {settings?.termsAndConditions || "Payment is strictly due upon date indicated on this invoice sheet. Interest at 18% p.a. applicable on delayed settlements."}
            </div>

            <div className="flex flex-col items-center text-center relative pr-4">
              {/* Circular MindZed Stamp Watermark */}
              <div className="relative w-24 h-24 mb-1">
                <Image
                  src="/logos/mindzedStampCircular.png"
                  alt="MindZed Stamp"
                  fill
                  className="object-contain opacity-85"
                />
              </div>
              <span className="text-[11px] font-semibold text-black uppercase font-data-mono">
                For MindZed Technologies Pvt Ltd
              </span>
              <span className="text-[10px] text-black/50">Authorized Signatory</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
