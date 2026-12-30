import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { readFile } from "node:fs/promises";
import db from "../prisma";
import { hash, type Snapshot } from "./documents";
import { invoicePdf } from "./pdf";

export function storage() {
  const {
    R2_ENDPOINT: endpoint,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
  } = process.env;
  if (!endpoint || !accessKeyId || !secretAccessKey) return null;
  return new S3Client({
    endpoint,
    region: "auto",
    credentials: { accessKeyId, secretAccessKey },
    maxAttempts: 2,
    requestHandler: { requestTimeout: 7000, connectionTimeout: 3000 },
  });
}
export const bucket = () => process.env.R2_BUCKET || "infinity-erp";
export async function branding() {
  const asset = async (name: string) =>
    process.env[name]
      ? readFile(process.env[name]!)
      : process.env[name + "_BASE64"]
        ? Buffer.from(process.env[name + "_BASE64"]!, "base64")
        : undefined;
  return {
    seal: await asset("INVOICE_SEAL"),
    signature: await asset("INVOICE_SIGNATURE"),
  };
}
async function generate(snapshot: Snapshot) {
  return invoicePdf(snapshot, await branding());
}
export async function documentBytes(row: {
  id: string;
  snapshot: Snapshot;
  objectKey: string | null;
  checksum: string | null;
}) {
  if (row.snapshot.invoice.status === "DRAFT")
    return { bytes: await generate(row.snapshot), saved: false };
  const client = storage(),
    Bucket = bucket();
  if (row.objectKey) {
    if (!client) throw new Error("Archive storage unavailable");
    const file = await client.send(
      new GetObjectCommand({ Bucket, Key: row.objectKey }),
    );
    const bytes = Buffer.from(await file.Body!.transformToByteArray());
    if (hash(bytes) !== row.checksum)
      throw new Error("Archive integrity check failed");
    return { bytes, saved: true };
  }
  const bytes = await generate(row.snapshot);
  if (!client) return { bytes, saved: false };
  const checksum = hash(bytes);
  const Key =
    (process.env.R2_PREFIX || "finance") +
    "/invoices/" +
    row.snapshot.invoice.id +
    "/" +
    row.id +
    ".pdf";
  try {
    await client.send(
      new PutObjectCommand({
        Bucket,
        Key,
        Body: bytes,
        ContentType: "application/pdf",
        IfNoneMatch: "*",
        Metadata: { sha256: checksum },
      }),
    );
    await db.invoiceDocument.update({
      where: { id: row.id },
      data: { objectKey: Key, checksum },
    });
    return { bytes, saved: true };
  } catch (e) {
    if (e instanceof Error && e.name === "PreconditionFailed") {
      const existing = await client.send(new GetObjectCommand({ Bucket, Key }));
      const stored = Buffer.from(await existing.Body!.transformToByteArray());
      if (hash(stored) !== existing.Metadata?.sha256)
        throw new Error("Invalid archive");
      await db.invoiceDocument.update({
        where: { id: row.id },
        data: { objectKey: Key, checksum: hash(stored) },
      });
      return { bytes: stored, saved: true };
    }
    console.error("Invoice archive pending", row.id);
    return { bytes, saved: false };
  }
}
export async function archivePending(id: string) {
  try {
    if (!storage()) return;
    const rows = await db.invoiceDocument.findMany({
      where: { invoiceId: id, objectKey: null },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    for (const row of rows)
      await documentBytes({
        ...row,
        snapshot: row.snapshot as unknown as Snapshot,
      });
  } catch {
    console.error("Invoice PDF retry needed", id);
  }
}
