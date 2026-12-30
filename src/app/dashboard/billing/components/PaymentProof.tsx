"use client";
import { attachPaymentProof } from "@/actions/billing/invoice.actions";
import toast from "react-hot-toast";
import { useState } from "react";

export default function PaymentProof({id}:{id:string}) {
  const [busy,setBusy]=useState(false);
  return <details className="print:hidden text-zinc-300">
    <summary className="cursor-pointer underline">Add private proof</summary>
    <form className="py-2" onSubmit={async e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      if ((data.get("proof") as File).size>5242880) return void toast.error("Maximum file size is 5 MB.");
      setBusy(true);
      try { await attachPaymentProof(data); toast.success("Proof saved."); }
      catch { toast.error("Upload failed. Check the file and refresh before retrying."); }
      finally {setBusy(false);}
    }}>
      <input type="hidden" name="payment" value={id}/>
      <label>PDF, JPEG or PNG · 5 MB max
        <input required className="block py-2" type="file" name="proof" accept="image/jpeg,image/png,application/pdf"/>
      </label>
      <button disabled={busy} className="text-emerald-300 underline">{busy?"Uploading…":"Save proof"}</button>
    </form>
  </details>;
}
