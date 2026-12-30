import PaymentProof from "../components/PaymentProof";
import EmailDocument from "../components/EmailDocument";
import { paymentState } from "@/lib/billing/status";
// src/app/dashboard/billing/[invoiceId]/page.tsx

import React from "react";
import { auth } from "@/auth";
import { UserRole, InvoiceStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { getInvoiceById } from "@/actions/billing/invoice.actions";
import PaymentBadge from "../components/PaymentBadge";
import InvoicePreview from "../components/InvoicePreview";
import Link from "next/link";
import InvoiceDetailActions from "../components/InvoiceDetailActions";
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

  if (!invoice) {
    return (
      <div className="p-8 text-center text-text-muted">
        <h1 className="text-xl font-display font-semibold mb-2 text-text-primary">
          Invoice Not Found
        </h1>
        <Link
          href="/dashboard/billing"
          className="text-action-red hover:underline text-xs"
        >
          Return to Invoices Ledger
        </Link>
      </div>
    );
  }

  const currency = invoice.currency || "INR";
  const balanceDue = Math.max(0, invoice.totalAmount - invoice.amountPaid);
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
              <span className="material-symbols-outlined text-[15px]">
                arrow_back
              </span>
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
            <PaymentBadge invoice={invoice} />
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-card border border-border-subtle text-text-secondary font-data-mono text-[11px]">
              <span className="material-symbols-outlined text-[13px] text-text-muted">
                currency_exchange
              </span>
              {currency} •{" "}
              {invoice.gstEnabled
                ? "GST " +
                  (invoice.taxType === "IGST"
                    ? invoice.igstRate
                    : invoice.cgstRate + invoice.sgstRate) +
                  "%"
                : "No GST"}
            </span>
          </div>
        </div>

        {/* Right Toolbar: Actions */}
        {invoice.status !== "CANCELLED" && (
          <Link
            className="text-sm text-text-primary underline"
            href={"/dashboard/billing/sla?invoice=" + invoice.id}
          >
            Create separate hosting SLA
          </Link>
        )}
        {invoice.status !== "DRAFT" && (
          <EmailDocument
            key={invoice.updatedAt.toISOString()}
            email={invoice.client.contactEmail || ""}
            title={
              "Invoice " +
              invoice.invoiceNumber +
              " · " +
              paymentState(invoice).caption
            }
            url={"/api/billing/" + invoice.id + "/pdf"}
            invoiceId={invoice.id}
            version={invoice.updatedAt.toISOString()}
          />
        )}
        <InvoiceDetailActions
          key={invoice.updatedAt.toISOString()}
          invoiceId={invoice.id}
          status={invoice.status}
          totalAmount={invoice.totalAmount}
          amountPaid={invoice.amountPaid}
          currency={currency}
        />
      </section>

      <section className="flex flex-wrap gap-6 text-sm">
        <span>
          Total <strong>{formatCurrency(invoice.totalAmount, currency)}</strong>
        </span>
        <span>
          Received{" "}
          <strong>{formatCurrency(invoice.amountPaid, currency)}</strong>
        </span>
        <span>
          Balance{" "}
          <strong>
            {formatCurrency(
              invoice.status === "CANCELLED" ? 0 : balanceDue,
              currency,
            )}
          </strong>
        </span>
      </section>
      {invoice.payments.map((p) => (
        <div
          className="flex items-center flex-wrap gap-3 text-xs text-emerald-300"
          key={p.id}
        >
          {p.paymentDate.toLocaleDateString("en-IN", {
            timeZone: "Asia/Kolkata",
          })}{" "}
          · {p.method.replaceAll("_", " ")} · {p.reference} ·{" "}
          {formatCurrency(p.amount, currency)}
          {p.proofKey ? <a className="underline print:hidden" href={"/api/billing/proof?payment="+encodeURIComponent(p.id)}>Download private proof</a> : <PaymentProof id={p.id}/> }
          {!["DRAFT", "CANCELLED"].includes(invoice.status) && (
            <>
              <a
                className="underline"
                target="_blank"
                rel="noopener"
                href={
                  "/api/billing/" +
                  invoice.id +
                  "/pdf?receipt=" +
                  encodeURIComponent(p.id)
                }
              >
                View receipt
              </a>
              <a
                className="underline"
                href={
                  "/api/billing/" +
                  invoice.id +
                  "/pdf?receipt=" +
                  encodeURIComponent(p.id) +
                  "&download"
                }
              >
                Download
              </a>
              <EmailDocument
                email={invoice.client.contactEmail || ""}
                title={
                  "Payment receipt for " +
                  invoice.invoiceNumber +
                  " · " +
                  formatCurrency(p.amount, currency)
                }
                url={
                  "/api/billing/" +
                  invoice.id +
                  "/pdf?receipt=" +
                  encodeURIComponent(p.id)
                }
                invoiceId={invoice.id}
                receipt={p.id}
                buttonLabel="Email receipt"
              />
            </>
          )}
        </div>
      ))}
      {invoice.documents.length > 0 && (
        <details className="text-sm">
          <summary>Document history</summary>
          {invoice.documents.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center gap-3 py-1">
              <a
                className="block py-2 underline"
                href={"/api/billing/" + invoice.id + "/pdf?version=" + v.id}
                target="_blank"
                rel="noopener"
              >
                {v.createdAt.toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}{" "}
                · {v.state}
              </a>
              <EmailDocument
                email={invoice.client.contactEmail || ""}
                title={
                  "Historical invoice " +
                  invoice.invoiceNumber +
                  " · " +
                  v.state +
                  " · " +
                  v.createdAt.toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })
                }
                url={"/api/billing/" + invoice.id + "/pdf?version=" + v.id}
                invoiceId={invoice.id}
                history={v.id}
                buttonLabel="Email this version"
              />
            </div>
          ))}
        </details>
      )}
      <InvoicePreview
        key={invoice.updatedAt.toISOString()}
        id={invoice.id}
        draft={invoice.status === InvoiceStatus.DRAFT}
      />
    </div>
  );
}
