"use client";
import {useState} from "react";
import {states,type GST} from "@/lib/billing/gst";

export function readGST(form:HTMLFormElement, items:string[], reverse:boolean):GST {
 const data=new FormData(form);
 return {
   registered:data.get("registration")==="yes",
   gstin:String(data.get("recipientGST")||""),
   state:String(data.get("supplyState")||""),
   reverse,
   codes:items.map((item,i)=>({item,code:String(data.get("code-"+i)||"")})),
 };
}
export default function GstFields({initial,gstin,items,reverse,setReverse,origin,change}:{
 initial?:GST;gstin?:string; items:string[];reverse:boolean;setReverse:(v:boolean)=>void;
 origin:string;change:(v:"IGST"|"CGST_SGST")=>void;
}) {
 const [registered,set]=useState(initial?.registered?"yes":initial?"no":gstin?"yes":"");
 const style="mt-1 w-full rounded-lg bg-zinc-900 p-3 border border-white/15";
 return <fieldset className="grid gap-4 sm:grid-cols-2 text-sm rounded-xl p-4 border border-white/10">
   <legend>GST details · domestic supplies</legend>
   <label>Recipient registration<select required name="registration" className={style} value={registered} onChange={e=>set(e.target.value)}>
     <option value="">Choose status</option><option value="yes">Registered</option><option value="no">Unregistered</option>
   </select></label>
   {registered==="yes" && <label>Recipient GSTIN<input required name="recipientGST" defaultValue={initial?.gstin||gstin||""} className={style} maxLength={15} minLength={15}/></label>}
   <label>Place of supply<select required name="supplyState" defaultValue={initial?.state??""} className={style} onChange={e=>{
     if(origin && e.target.value) change(origin===e.target.value?"CGST_SGST":"IGST");
   }}><option value="">Choose state or territory</option>
   {Object.keys(states).sort().map(k=><option value={k} key={k}>{k} · {states[k]}</option>)}</select></label>
   <label className="self-center"><input type="checkbox" checked={reverse} onChange={e=>setReverse(e.target.checked)}/> Reverse charge · recipient pays GST</label>
   <p className="sm:col-span-2 text-xs text-zinc-400">Check the selected tax split and rate after choosing the place of supply. Use a separate description for each service code.</p>
   {items.map((item,i)=><label key={item} className="break-words">HSN/SAC · {item}<input name={"code-"+i} required pattern="[0-9]{4}([0-9]{2}){0,2}" inputMode="numeric" placeholder="4, 6 or 8 digits" defaultValue={initial?.codes.find(c=>c.item===item)?.code??""} className={style}/></label>)}
 </fieldset>;
}
