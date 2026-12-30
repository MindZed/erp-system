import { prefix, valid, readSla } from "@/lib/billing/sla-storage";
import { auth } from "@/auth";
import db from "@/lib/prisma";
import { storage, bucket } from "@/lib/billing/archive";
import { hash } from "@/lib/billing/documents";
import { slaInput, lastDay } from "@/lib/billing/sla";
import { slaPdf } from "@/lib/billing/sla-pdf";
import { ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3";

async function allowed() {
  const user = (await auth())?.user;
  return (
    user?.id &&
    !user.mustChangePassword &&
    ["ADMIN", "MANAGER"].includes(user.role)
  );
}

const fail = (msg: string, status = 400) => new Response(msg, { status });
const unavailable = () =>
  fail(
    "Could not access the private SLA archive. Check R2 settings and retry.",
    503,
  );
function pdf(bytes: Uint8Array, name: string) {
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="SLA-' + name + '"',
      "Cache-Control": "private, no-store",
    },
  });
}
export async function GET(req: Request) {
  if (!(await allowed())) return fail("Access denied", 403);
  const q = new URL(req.url).searchParams,
    id = q.get("project") || "",
    file = q.get("file");
  if (
    !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
    (file !== null && !valid.test(file))
  )
    return fail("Invalid request");
  const client = storage();
  if (!client) return unavailable();
  const Bucket = bucket(),
    Prefix = prefix(id);
  try {
    if (file) return pdf(await readSla(id, file), file);
    const files: string[] = [];
    let token: string | undefined;
    do {
      const page = await client.send(
        new ListObjectsV2Command({ Bucket, Prefix, ContinuationToken: token }),
      );
      for (const item of page.Contents || []) {
        const f = item.Key?.slice(Prefix.length);
        if (f && valid.test(f)) files.push(f);
      }
      token = page.NextContinuationToken;
    } while (token);
    return Response.json(files.sort().reverse(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return unavailable();
  }
}
export async function POST(req: Request) {
  if (!(await allowed())) return fail("Access denied", 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return fail("Expected JSON");
  const input = await req.json().catch(() => null);
  const parsed = slaInput.safeParse(input?.terms);
  if (!parsed.success)
    return fail(
      "Check all terms, dates, duration and uptime. Maximum term is 100 years.",
    );
  const terms = parsed.data;
  const project = await db.project.findUnique({
    where: { id: terms.projectId },
    include: { client: true },
  });
  if (!project) return fail("Project unavailable");
  const invoice = terms.invoiceId
    ? await db.invoice.findFirst({
        where: {
          id: terms.invoiceId,
          projectId: project.id,
          clientId: project.clientId,
          status: { not: "CANCELLED" },
        },
      })
    : null;
  if (terms.invoiceId && !invoice)
    return fail("Invoice unavailable for this project");
  const agency = await db.agencySettings.findFirst();
  if (!agency?.companyName)
    return fail("Configure the agency name in Billing first.");
  const agreement = {
    terms,
    provider: agency.companyName,
    client: project.client.companyName || project.client.name,
    project: project.name,
    invoice: invoice?.invoiceNumber || "",
    end: lastDay(terms),
  };
  const digest = hash(JSON.stringify(agreement)).slice(0, 32);
  const file = terms.start + "_" + agreement.end + "_" + digest + ".pdf";
  const save = input.save === true;
  if (save && input.preview !== digest)
    return fail("Details changed. Preview the agreement again.", 409);
  const bytes = await slaPdf(agreement, digest.slice(0, 12), !save);
  if (!save) {
    const response = pdf(bytes, "draft.pdf");
    response.headers.set("X-Preview", digest);
    return response;
  }
  const client = storage();
  if (!client) return unavailable();
  try {
    await client.send(
      new PutObjectCommand({
        Bucket: bucket(),
        Key: prefix(project.id) + file,
        ContentType: "application/pdf",
        Body: bytes,
        Metadata: { sha256: hash(bytes) },
        IfNoneMatch: "*",
      }),
    );
  } catch (e) {
    if (!(e instanceof Error && e.name === "PreconditionFailed"))
      return unavailable();
  }
  try {
    await readSla(terms.projectId, file);
  } catch {
    return unavailable();
  }
  return Response.json({ file });
}
