import { receiptFile } from "@/lib/billing/receipt";
import { auth } from "@/auth";
import db from "@/lib/prisma";
import { capture, type Snapshot } from "@/lib/billing/documents";
import { documentBytes } from "@/lib/billing/archive";
export const runtime = "nodejs";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  const user = (await auth())?.user;
  if (
    !user?.id ||
    user.mustChangePassword ||
    !["MANAGER", "ADMIN"].includes(user.role)
  )
    return new Response("Access denied", { status: 403 });
  const { invoiceId } = await params;
  const query = new URL(req.url).searchParams;
  const version = query.get("version");
  const receipt = query.get("receipt");
  try {
    if (receipt) {
      const file = await receiptFile(invoiceId, receipt);
      if (!file) return new Response("Receipt not found", { status: 404 });
      return new Response(new Uint8Array(file.bytes), {
        headers: {
          "Content-Type": "application/pdf",
          "Cache-Control": "private, no-store",
          "Content-Disposition":
            (query.has("download") ? "attachment" : "inline") +
            '; filename="' +
            file.filename +
            '"',
          "X-Archive": file.saved ? "stored" : "preview",
        },
      });
    }
    const doc = version
      ? await db.invoiceDocument.findFirst({
          where: { id: version, invoiceId },
        })
      : await db.$transaction((tx) => capture(tx, invoiceId), {
          isolationLevel: "RepeatableRead",
        });
    if (!doc) return new Response("Document not found", { status: 404 });
    const snapshot = doc.snapshot as unknown as Snapshot;
    const { bytes, saved } = await documentBytes({ ...doc, snapshot });
    const filename =
      snapshot.invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "-") +
      "-" +
      doc.state.replace(/[^a-zA-Z]+/g, "-") +
      ".pdf";
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "private, no-store",
        "Content-Disposition":
          (query.has("download") ? "attachment" : "inline") +
          '; filename="' +
          filename +
          '"',
        "X-Archive": saved ? "stored" : "preview",
      },
    });
  } catch {
    return new Response(
      "Invoice PDF unavailable. Check billing settings and storage, then retry.",
      { status: 503 },
    );
  }
}
