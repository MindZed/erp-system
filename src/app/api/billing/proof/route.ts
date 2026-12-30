import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { readProof } from "@/lib/billing/proof";

export async function GET(request:Request) {
  const user=(await auth())?.user;
  if (!user?.id || !["ADMIN","MANAGER"].includes(user.role)) return new Response(null,{status:403});
  const id=new URL(request.url).searchParams.get("payment")||"";
  const payment=await prisma.invoicePayment.findUnique({where:{id},select:{proofKey:true}});
  if (!payment?.proofKey) return new Response(null,{status:404});
  const ext=payment.proofKey.split(".").pop();
  try {
    return new Response(new Uint8Array(await readProof(payment.proofKey)), {headers:{
      "Content-Type":"application/octet-stream","Content-Disposition":"attachment; filename=payment-proof."+ext,
      "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
    }});
  } catch { return new Response("Proof unavailable",{status:503}); }
}
