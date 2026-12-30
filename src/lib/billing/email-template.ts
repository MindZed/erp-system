import { paymentState, type InvoiceAmounts } from "./status";

export function invoiceMailDefaults(invoice: InvoiceAmounts & {invoiceNumber:string;gstEnabled:boolean},balance:string,today?:string) {
  const state = paymentState(invoice,today);
  const overdue = state.code === "OVERDUE";
  const paid = state.code === "PAID";
  const partial = state.partial && !paid;
  const title = (invoice.gstEnabled ? "Tax invoice " : "Invoice ") + invoice.invoiceNumber;
  const subject = (overdue ? "Payment reminder · " : "") + title + " · " + state.caption;
  const due = invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"}) : "";
  const message = paid ? "Thank you for your payment. Your invoice is paid in full."
    : overdue ? "The outstanding balance of " + balance + " was due on " + due + ". Please arrange payment or let us know if you have already paid."
    : state.code === "DUE" ? "The remaining balance of " + balance + " is due today."
    : "The balance of " + balance + (due ? " is due on " + due : " is outstanding") + ".";
  return {title,subject,receipt:paid || partial,overdue,
    text:"Hello,\n\n"+ (partial ? "Thank you for your partial payment. " : "")+message+
    "\n\nPlease find the documents for "+invoice.invoiceNumber+" attached for your records. If you have any questions, please reply to this email.\n\nKind regards,\nMindZed Technologies"};
}

const escapeHtml = (value:string) => value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");

export function emailHtml(subject:string, message:string, files:string[]) {
  const rows=files.map(name=>'<tr><td style="padding:11px 0;border-top:1px solid #e3e5ec;font-size:14px;overflow-wrap:anywhere"><strong style="color:#bd163a;font-size:11px">PDF</strong>&nbsp;&nbsp; '+escapeHtml(name)+'</td></tr>').join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f2f3f7;color:#232638;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 8px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:white;border-radius:14px;overflow:hidden;text-align:left">
<tr><td style="background:#171825;border-top:5px solid #ef284b;padding:25px 26px;color:white"><b style="font-size:23px;letter-spacing:1px">MIND<span style="color:#ff546e">ZED</span></b><br><span style="font-size:10px;letter-spacing:3px;color:#d1d3df">TECHNOLOGIES</span></td></tr>
<tr><td style="padding:26px;overflow-wrap:anywhere"><h1 style="margin:0 0 20px;font-size:21px;line-height:1.35;color:#181926">${escapeHtml(subject)}</h1>
<div style="font-size:15px;line-height:1.65;color:#35394b">${escapeHtml(message).replace(/\r?\n/g,"<br>")}</div>
<table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="margin-top:26px;table-layout:fixed"><tr><td style="font-size:11px;letter-spacing:1.6px;color:#64697c;padding-bottom:10px">ATTACHMENTS (${files.length})</td></tr>${rows}</table></td></tr>
<tr><td style="background:#fafafd;border-top:1px solid #e3e5ec;padding:18px 26px;font-size:12px;color:#606579">MindZed Technologies &nbsp; · &nbsp; <a style="color:#aa1633" href="mailto:hello@mindzed.tech">hello@mindzed.tech</a></td></tr>
</table></td></tr></table></body></html>`;
}
