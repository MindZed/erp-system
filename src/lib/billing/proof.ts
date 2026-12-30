import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { bucket, storage } from "./archive";
import { hash } from "./documents";

export async function readProof(Key: string) {
  const client = storage();
  if (!client) throw Error("Payment storage unavailable.");
  const response = await client.send(new GetObjectCommand({Bucket:bucket(),Key}));
  const bytes = Buffer.from(await response.Body!.transformToByteArray());
  if (!Key.endsWith("/"+hash(bytes)+"."+Key.split(".").pop())) throw Error("Proof integrity check failed.");
  return bytes;
}

export async function storeProof(invoiceId:string, paymentId:string, file:File) {
  if (!file.size || file.size>5*1024*1024) throw Error("Choose a file up to 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = bytes.subarray(0,5).toString()==="%PDF-" && bytes.subarray(-1024).includes("%%EOF") ? "pdf"
    : bytes.subarray(0,8).toString("hex")==="89504e470d0a1a0a" && bytes.subarray(-12).includes("IEND") ? "png"
    : bytes.subarray(0,3).toString("hex")==="ffd8ff" && bytes.subarray(-2).toString("hex")==="ffd9" ? "jpg" : null;
  if (!ext) throw Error("Select a PDF, PNG or JPEG payment proof.");
  const client = storage();
  if (!client) throw Error("Payment storage unavailable.");
  const Key = [process.env.R2_PREFIX || "finance","payment-proofs",invoiceId,paymentId,hash(bytes)+"."+ext].join("/");
  await client.send(new PutObjectCommand({Bucket:bucket(),Key,Body:bytes,Metadata:{sha256:hash(bytes)},ContentType:"application/octet-stream"}));
  await readProof(Key);
  return Key;
}
