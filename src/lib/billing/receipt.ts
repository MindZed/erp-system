import PDFDocument from "pdfkit";
import { join } from "node:path";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import db from "../prisma";
import { capture, hash, type Snapshot } from "./documents";
import { branding, bucket, storage } from "./archive";

export async function receiptPdf(snapshot: Snapshot, paymentId: string) {
  const { invoice: i, company } = snapshot;
  const p = i.payments.find((row) => row.id === paymentId);
  if (!p || p.amount <= 0 || ["DRAFT", "CANCELLED"].includes(i.status))
    throw Error("Invalid receipt");
  const d = new PDFDocument({
    size: "A4",
    margin: 0,
    info: { Title: "Payment receipt " + i.invoiceNumber },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    d.on("data", (b) => chunks.push(b));
    d.on("end", () => resolve(Buffer.concat(chunks)));
    d.on("error", reject);
  });
  for (const face of ["400Regular", "700Bold"])
    d.registerFont(
      face[0],
      join(
        process.cwd(),
        "node_modules/@expo-google-fonts/inter",
        face,
        "Inter_" + face + ".ttf",
      ),
    );
  const color = "#191920",
    gray = "#565969";
  function text(
    value: string,
    x: number,
    y: number,
    width: number,
    size = 11,
    ink = color,
    bold = false,
  ) {
    d.font(bold ? "7" : "4")
      .fillColor(ink)
      .fontSize(size)
      .text(value, x, y, { width, lineGap: 2 });
  }
  d.rect(0, 0, 596, 92).fill(color).rect(0, 0, 6, 92).fill("#ea2542");
  d.image(join(process.cwd(), "public/invoice-logo.png"), 40, 28, {
    width: 165,
  });
  text("Payment receipt", 322, 25, 240, 22, "#ffffff", true);
  text(
    "RCPT-" + hash(p.id).slice(0, 16).toUpperCase(),
    322,
    57,
    225,
    10,
    "white",
  );
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: i.currency,
  }).format(p.amount);
  d.rect(40, 122, 515, 86).fill("#edf9f4");
  text("AMOUNT RECEIVED", 56, 138, 270, 9, "#067052", true);
  text(amount, 56, 158, 300, 23, "#067052", true);
  text("PAYMENT DATE", 364, 138, 170, 9, "#067052", true);
  text(
    new Date(p.paymentDate).toLocaleDateString("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    364,
    163,
    170,
    14,
    color,
    true,
  );
  let y = 242;
  for (const [label, value] of [
    ["Received from", i.client.companyName || i.client.name],
    ["Received by", company.companyName],
    ["Invoice", i.invoiceNumber],
    ["Project", i.project.name],
    ["Payment method", p.method.replaceAll("_", " ")],
    ["Transaction reference", p.reference || "—"],
  ]) {
    const v = value.replace(/\s+/g, " ").trim();
    const height = d
      .font("4")
      .fontSize(11)
      .heightOfString(v, { width: 340, lineGap: 2 });
    if (y + height > 745) {
      d.addPage();
      y = 56;
    }
    text(label, 40, y, 155, 10, gray, true);
    text(v, 210, y, 340);
    y += Math.max(44, height + 24);
    d.rect(40, y - 15, 515, 0.6).fill("#dedfe8");
  }
  if (y + 200 > 795) {
    d.addPage();
    y = 56;
  }
  text(
    "This receipt acknowledges the payment shown above. Refer to the invoice for the current balance.",
    40,
    y + 12,
    490,
    10,
    gray,
  );
  const assets = await branding();
  if (assets.seal) d.image(assets.seal, 300, y + 70, { fit: [90, 90] });
  if (assets.signature)
    d.image(assets.signature, 416, y + 66, { fit: [134, 64] });
  text("M. A. K. Jillani", 425, y + 139, 130, 11, color, true);
  text("Authorized signatory", 425, y + 158, 130, 9, gray);
  d.rect(40, 782, 515, 0.7).fill("#dedfe8");
  text(
    "hello@mindzed.tech     /     +91 6290509865",
    40,
    800,
    420,
    9,
    color,
    true,
  );
  text("mindzed.tech", 475, 800, 90, 9, "#ca1639", true);
  d.end();
  return result;
}

export async function receiptFile(invoiceId: string, paymentId: string) {
  const payment = await db.invoicePayment.findFirst({
    where: {
      id: paymentId,
      invoiceId,
      amount: { gt: 0 },
      invoice: { status: { notIn: ["DRAFT", "CANCELLED"] } },
    },
    select: { id: true, invoice: { select: { invoiceNumber: true } } },
  });
  if (!payment) return null;
  const client = storage(),
    Bucket = bucket(),
    filename = "Receipt-" + hash(payment.id + "/" + payment.invoice.invoiceNumber).slice(0, 16) + ".pdf";
  const Key =
    (process.env.R2_PREFIX || "finance") +
    "/receipts/" +
    invoiceId +
    "/" +
    filename;
  async function read() {
    const obj = await client!.send(new GetObjectCommand({ Bucket, Key }));
    const bytes = Buffer.from(await obj.Body!.transformToByteArray());
    if (hash(bytes) !== obj.Metadata?.sha256) throw Error("Corrupt receipt");
    return { bytes, filename, saved: true };
  }
  if (client) {
    try {
      return await read();
    } catch (e) {
      if (!(e instanceof Error && e.name === "NoSuchKey")) throw e;
    }
  }
  const doc = await db.$transaction((tx) => capture(tx, invoiceId), {
    isolationLevel: "RepeatableRead",
  });
  const bytes = await receiptPdf(doc.snapshot, paymentId);
  if (!client) return { bytes, filename, saved: false };
  try {
    await client.send(
      new PutObjectCommand({
        Bucket,
        Key,
        Body: bytes,
        ContentType: "application/pdf",
        IfNoneMatch: "*",
        Metadata: { sha256: hash(bytes) },
      }),
    );
  } catch (e) {
    if (!(e instanceof Error && e.name === "PreconditionFailed")) throw e;
  }
  return read();
}
