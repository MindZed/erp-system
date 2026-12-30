import { serviceSchema } from "@/lib/billing/hosting";
import { auth } from "@/auth";
import db from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import Editor from "./Editor";
import { indiaDay } from "@/lib/billing/status";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string; service?: string }>;
}) {
  const user = (await auth())?.user;
  if (
    !user?.id ||
    user.mustChangePassword ||
    !["ADMIN", "MANAGER"].includes(user.role)
  )
    redirect("/dashboard");
  const { invoice, service } = await searchParams;
  const record = service
    ? await db.hostingService.findUnique({ where: { id: service } })
    : null;
  if (service && !record) notFound();
  const plan = record ? serviceSchema.parse(record.config) : null;
  const source = invoice
    ? await db.invoice.findFirst({
        where: { id: invoice, status: { not: "CANCELLED" } },
        select: {
          id: true,
          invoiceNumber: true,
          projectId: true,
          lineItems: { select: { description: true } },
        },
      })
    : null;
  if (invoice && !source) notFound();
  const projects = await db.project.findMany({
    select: {
      id: true,
      name: true,
      client: { select: { name: true, companyName: true, contactEmail: true } },
    },
    orderBy: { name: "asc" },
  });
  return (
    <main className="max-w-6xl mx-auto p-6 space-y-5 text-text-primary">
      <Link className="text-sm text-text-secondary" href="/dashboard/billing">
        ← Billing
      </Link>
      <h1 className="text-3xl font-semibold">
        Hosting service level agreements
      </h1>
      <p className="text-sm text-text-secondary">
        Create a separate agreement for signature. Saving a PDF won’t issue a
        bill, record a payment or send anything to the client.
      </p>
      <Editor
        plan={
          plan
            ? {
                start: plan.start,
                length: plan.length,
                unit: plan.unit,
                service: plan.name,
                scope: plan.resources || plan.plan,
                projectId: record!.projectId,
              }
            : undefined
        }
        key={service || source?.id || "new"}
        today={indiaDay()}
        projects={projects.map((p) => ({
          id: p.id,
          email: p.client.contactEmail || "",
          label: p.name + " · " + (p.client.companyName || p.client.name),
        }))}
        source={
          source
            ? {
                id: source.id,
                number: source.invoiceNumber,
                project: source.projectId,
                service:
                  source.lineItems
                    .find((l) => /hosting/i.test(l.description))
                    ?.description.slice(0, 160) || "",
              }
            : null
        }
      />
    </main>
  );
}
