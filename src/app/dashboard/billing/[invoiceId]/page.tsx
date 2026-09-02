import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { getInvoiceById } from "@/actions/billing/invoice.actions";
import { getAgencySettings } from "@/actions/billing/settings.actions";
import Link from "next/link";
import { MaterialSymbolsArrowBackRounded, MindzedSvg } from "@/app/components/Svgs/svgs";
import InvoiceDetailActions from "../components/InvoiceDetailActions";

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
      <div className="p-8 text-center text-white/50">
        <h1 className="text-2xl font-bold mb-4">Invoice Not Found</h1>
        <Link href="/dashboard/billing" className="text-red-500 hover:underline">Return to Billing</Link>
      </div>
    );
  }

  const balanceDue = invoice.totalAmount - invoice.amountPaid;

  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-transparent print:p-0 print:bg-white print:text-black">
      
      {/* HEADER (Non-printable) */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/10 pb-6 mb-10 gap-6 print:hidden">
        <div>
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter">
            Invoice <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600">Detail</span>
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-2">
            {invoice.invoiceNumber} • {invoice.status}
          </p>
        </div>
        <div className="flex flex-col items-end gap-4">
          <Link
            href="/dashboard/billing"
            className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-[10px] font-black uppercase tracking-widest group"
          >
            <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            Back to Billing
          </Link>
          <InvoiceDetailActions 
            invoiceId={invoice.id} 
            status={invoice.status} 
            totalAmount={invoice.totalAmount} 
            amountPaid={invoice.amountPaid} 
          />
        </div>
      </div>

      {/* PRINTABLE INVOICE CONTAINER */}
      <div className="max-w-4xl mx-auto bg-white text-black p-10 md:p-16 rounded-2xl shadow-2xl print:shadow-none print:p-0 print:mx-0 print:w-full">
        
        {/* INVOICE HEADER */}
        <div className="flex justify-between items-start border-b-2 border-gray-100 pb-10 mb-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center print:bg-black">
              <MindzedSvg className="h-10 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-black uppercase tracking-tighter">{settings?.companyName || "MINDZED"}</h2>
              <p className="text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase whitespace-pre-wrap mt-1">
                {settings?.address || "Infinity ERP"}
              </p>
              {settings?.taxId && (
                <p className="text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase mt-1">
                  Tax ID: {settings.taxId}
                </p>
              )}
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-4xl font-black uppercase text-gray-200 tracking-widest mb-2">INVOICE</h1>
            <p className="font-mono font-bold text-gray-700">{invoice.invoiceNumber}</p>
          </div>
        </div>

        {/* INVOICE INFO */}
        <div className="grid grid-cols-2 gap-10 mb-12">
          <div>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Billed To</h3>
            <p className="font-bold text-lg">{invoice.client?.name}</p>
            {invoice.client?.contactEmail && <p className="text-sm text-gray-600 mt-1">{invoice.client.contactEmail}</p>}
            {invoice.client?.phone && <p className="text-sm text-gray-600">{invoice.client.phone}</p>}
            <p className="text-sm text-gray-600 mt-2">Project: <span className="font-bold">{invoice.project?.name}</span></p>
          </div>
          <div className="text-right">
            <div className="mb-4">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Date of Issue</h3>
              <p className="font-mono font-bold">{new Date(invoice.issueDate).toLocaleDateString("en-GB")}</p>
            </div>
            {invoice.dueDate && (
              <div>
                <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Due Date</h3>
                <p className="font-mono font-bold text-red-600">{new Date(invoice.dueDate).toLocaleDateString("en-GB")}</p>
              </div>
            )}
          </div>
        </div>

        {/* LINE ITEMS */}
        <div className="mb-12">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-900">
                <th className="py-3 text-left text-[10px] font-black uppercase tracking-widest text-gray-500">Description</th>
                <th className="py-3 text-right text-[10px] font-black uppercase tracking-widest text-gray-500">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {/* Tasks */}
              {invoice.tasks.map((task: any) => (
                <tr key={task.id}>
                  <td className="py-4">
                    <p className="font-bold text-gray-900">{task.name}</p>
                    {task.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{task.description}</p>}
                  </td>
                  <td className="py-4 text-right font-mono font-bold">
                    ₹{task.price?.toLocaleString()}
                  </td>
                </tr>
              ))}
              {/* Custom Line Items */}
              {invoice.lineItems.map((item: any) => (
                <tr key={item.id}>
                  <td className="py-4">
                    <p className="font-bold text-gray-900">{item.description}</p>
                    {item.quantity !== 1 && <p className="text-xs text-gray-500 mt-1">Qty: {item.quantity} × ₹{item.unitPrice}</p>}
                  </td>
                  <td className="py-4 text-right font-mono font-bold">
                    ₹{item.amount?.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* TOTALS */}
        <div className="flex justify-between mb-16 gap-10">
          <div className="w-1/2">
            {/* Bank Details section */}
            {settings?.bankDetails && (
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 text-sm text-gray-700 whitespace-pre-wrap h-full">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Payment Details</h3>
                {settings.bankDetails}
              </div>
            )}
          </div>
          
          <div className="w-1/2 space-y-3">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span className="font-mono">₹{invoice.subtotal.toLocaleString()}</span>
            </div>
            
            {invoice.discountAmount > 0 && (
              <div className="flex justify-between text-sm text-emerald-600">
                <span>Discount</span>
                <span className="font-mono">-₹{invoice.discountAmount.toLocaleString()}</span>
              </div>
            )}
            
            {invoice.gstEnabled && (
              <>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>CGST ({invoice.cgstRate}%)</span>
                  <span className="font-mono">₹{invoice.cgstAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600 border-b border-gray-200 pb-3">
                  <span>SGST ({invoice.sgstRate}%)</span>
                  <span className="font-mono">₹{invoice.sgstAmount.toLocaleString()}</span>
                </div>
              </>
            )}
            
            <div className="flex justify-between items-end pt-2">
              <span className="text-xl font-black uppercase tracking-widest">Total Amount</span>
              <span className="text-2xl font-mono font-black text-gray-900">₹{invoice.totalAmount.toLocaleString()}</span>
            </div>

            {invoice.amountPaid > 0 && (
              <div className="flex justify-between items-end pt-2 text-emerald-600">
                <span className="text-sm font-bold uppercase tracking-widest">Amount Paid</span>
                <span className="text-lg font-mono font-black">-₹{invoice.amountPaid.toLocaleString()}</span>
              </div>
            )}

            <div className="flex justify-between items-end pt-4 border-t-2 border-gray-200">
              <span className="text-xl font-black uppercase tracking-widest text-red-500">Balance Due</span>
              <span className="text-2xl font-mono font-black text-red-600">₹{balanceDue.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* NOTES & TERMS FOOTER */}
        <div className="grid grid-cols-2 gap-6 mb-12">
          {invoice.notes && (
            <div className="p-6 bg-gray-50 rounded-xl border border-gray-100">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Invoice Notes</h3>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{invoice.notes}</p>
            </div>
          )}
          {settings?.termsAndConditions && (
            <div className="p-6 bg-gray-50 rounded-xl border border-gray-100 col-start-1 col-end-3">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Terms & Conditions</h3>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{settings.termsAndConditions}</p>
            </div>
          )}
        </div>

        <div className="border-t-2 border-gray-100 pt-8 mt-auto text-center">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">
            Thank you for your business.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {settings?.companyName || "Mindzed ERP"}
          </p>
        </div>

      </div>
    </div>
  );
}
