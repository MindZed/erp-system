import {z} from "zod";

export const states:Record<string,string>={
 "01":"Jammu and Kashmir","02":"Himachal Pradesh","03":"Punjab","04":"Chandigarh","05":"Uttarakhand","06":"Haryana","07":"Delhi","08":"Rajasthan","09":"Uttar Pradesh","10":"Bihar","11":"Sikkim","12":"Arunachal Pradesh","13":"Nagaland","14":"Manipur","15":"Mizoram","16":"Tripura","17":"Meghalaya","18":"Assam","19":"West Bengal","20":"Jharkhand","21":"Odisha","22":"Chhattisgarh","23":"Madhya Pradesh","24":"Gujarat","26":"Dadra and Nagar Haveli and Daman and Diu","27":"Maharashtra","29":"Karnataka","30":"Goa","31":"Lakshadweep","32":"Kerala","33":"Tamil Nadu","34":"Puducherry","35":"Andaman and Nicobar Islands","36":"Telangana","37":"Andhra Pradesh","38":"Ladakh"
};
export const gstSchema=z.object({
  state:z.string().regex(/^\d{2}$/).refine(s=>!!states[s],"Choose place of supply"),
  gstin:z.string().trim().toUpperCase().regex(/^(?:[0-9]{2}[A-Z0-9]{13})?$/,"Check recipient GSTIN"),
  registered:z.boolean(),
  reverse:z.boolean(),
  codes:z.array(z.object({item:z.string().trim().min(1),code:z.string().regex(/^\d{4}(?:\d{2}){0,2}$/,"Use a 4, 6 or 8 digit HSN/SAC")}))
}).refine(g=>g.registered===Boolean(g.gstin),"Confirm registration and GSTIN");
export type GST=z.infer<typeof gstSchema>;
export function checkGST(value:unknown,taxType:string,supplier:string|null|undefined,items:string[]){
  const parsed=gstSchema.safeParse(value);
  if(!parsed.success) throw Error("Edit the draft to complete GST details including place of supply and HSN/SAC.");
  const g=parsed.data;
  if(!supplier || !states[supplier.slice(0,2)]) throw Error("Check supplier GSTIN in agency settings.");
  const expected=supplier.slice(0,2)===g.state?"CGST_SGST":"IGST";
  if(taxType!==expected) throw Error("Check tax type against the place of supply.");
  if(items.some(item=>!g.codes.some(c=>c.item===item.trim())) || g.codes.some(c=>g.codes.some(other=>other.item===c.item && other.code!==c.code)))
    throw Error("Each distinct item needs one HSN/SAC. Use separate descriptions for different codes.");
  return g;
}
