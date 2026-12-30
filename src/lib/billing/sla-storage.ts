import { bucket, storage } from "./archive";
import { hash } from "./documents";
import { GetObjectCommand } from "@aws-sdk/client-s3";
export const prefix = (id: string) =>
  (process.env.R2_PREFIX || "finance") + "/hosting-slas/" + id + "/";
export const valid = /^\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}_[a-f0-9]{32}\.pdf$/;

export async function readSla(project: string, file: string) {
  const client = storage();
  if (!client || !/^[a-zA-Z0-9_-]{1,100}$/.test(project) || !valid.test(file))
    throw Error("Invalid SLA");
  const obj = await client.send(
    new GetObjectCommand({ Bucket: bucket(), Key: prefix(project) + file }),
  );
  const bytes = Buffer.from(await obj.Body!.transformToByteArray());
  if (hash(bytes) !== obj.Metadata?.sha256)
    throw Error("Archive integrity check failed");
  return bytes;
}
