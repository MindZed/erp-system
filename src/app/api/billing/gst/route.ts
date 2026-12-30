import {states,type GST} from "@/lib/billing/gst";
import {auth} from "@/auth";
import prisma from "@/lib/prisma";
import type {Snapshot} from "@/lib/billing/documents";

function csv(row:(string|number)[]) {
  return row.map(value=>{
    const raw=String(value);
    const safe=typeof value==="string" && /^\s*[=+@-]/.test(raw) ? "'"+raw : raw;
    return '"' + safe.replaceAll('"','""') + '"';
  }).join(",");
}

export async function GET(request:Request) {
  const user=(await auth())?.user;
  if(!user?.id || !["ADMIN","MANAGER"].includes(user.role)) return new Response(null,{status:403});
  const month=new URL(request.url).searchParams.get("month")||"";
  if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) return new Response("Select a month",{status:400});
  const from=new Date(month+"-01T00:00:00Z"), to=new Date(from);
  to.setUTCMonth(to.getUTCMonth()+1);
  const bills=await prisma.invoice.findMany({
    where:{issueDate:{gte:from,lt:to},status:{not:"DRAFT"},NOT:{invoiceNumber:{startsWith:"DRAFT-"}}},
    orderBy:[{issueDate:"asc"},{invoiceNumber:"asc"}],
    include:{documents:{select:{snapshot:true},orderBy:{createdAt:"desc"},take:1}},
  });
  const lines=[csv(["Invoice","Issue date","Status","Client","GSTIN","Billing address","Currency","Subtotal","Discount","Net before tax","Tax type","CGST","SGST","IGST","Total","Place of supply","Reverse charge","HSN/SAC","Review flags"])];
  const totals=Array(7).fill(0);
  for(const i of bills) {
    const snap=i.documents[0]?.snapshot as unknown as Snapshot|undefined;
    const g=snap?.invoice.gstDetails as GST|undefined;
    const party=snap?.invoice.client;
    const amounts=[i.subtotal,i.discountAmount,Number((i.subtotal-i.discountAmount).toFixed(2)),i.cgstAmount,i.sgstAmount,i.igstAmount,i.totalAmount];
    const flags=[
      !snap && "Missing issued snapshot",!party?.address && "Missing address",!g && i.gstEnabled && "Review missing GST details",!party?.gstId && !g && "Confirm registration",
      i.currency!=="INR" && "Review FX separately",i.status==="CANCELLED" && "Excluded cancellation",
      i.taxType==="NONE" && "Check tax treatment",amounts.some(a=>a!==Number(a.toFixed(2))) && "Check fractional paise",
    ].filter(Boolean).join(" / ");
    if(i.status!=="CANCELLED" && i.currency==="INR") amounts.forEach((a,k)=>totals[k]+=Math.round(a*100));
    lines.push(csv([i.invoiceNumber,i.issueDate.toISOString().slice(0,10),i.status,party?.companyName||party?.name||"",party?.gstId||"",party?.address||"",i.currency,...amounts.slice(0,3),i.taxType,...amounts.slice(3),g?g.state+" "+states[g.state]:"",g?(g.reverse?"Yes":"No"):"",g?.codes.map(c=>c.item+" "+c.code).join(" / ")||"",flags]));
  }
  const sums=totals.map(x=>x/100);
  lines.push(csv(["INR review totals",month,"Excludes cancelled","","","","INR",...sums.slice(0,3),"",...sums.slice(3),"","","","Check SAC, place of supply, notes and adjustments before filing"]));
  return new Response("\uFEFF"+lines.join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=gst-sales-"+month+".csv","Cache-Control":"private, no-store"}});
}
