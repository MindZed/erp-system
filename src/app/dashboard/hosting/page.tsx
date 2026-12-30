import { auth } from "@/auth";
import db from "@/lib/prisma";
import { redirect } from "next/navigation";
import { indiaDay } from "@/lib/billing/status";
import { serviceSchema } from "@/lib/billing/hosting";
import Register from "./Register";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const user = (await auth())?.user;
  if (
    !user?.id ||
    user.mustChangePassword ||
    !["ADMIN", "MANAGER"].includes(user.role)
  )
    redirect("/dashboard");
  const { service } = await searchParams;
  const [projects, rows, events, settings] = await Promise.all([
    db.project.findMany({
      select: {
        id: true,
        name: true,
        client: {
          select: { name: true, companyName: true, contactEmail: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    db.hostingService.findMany({
      orderBy: { expires: "asc" },
      include: {
        events: {
          where: { kind: "Renewal draft" },
          orderBy: { createdAt: "desc" },
          select: {
            invoice: {
              select: { id: true, invoiceNumber: true, status: true },
            },
          },
        },
      },
    }),
    db.hostingEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { invoice: { select: { invoiceNumber: true } } },
    }),
    db.clientEmailSettings.findUnique({ where: { id: 1 } }),
  ]);
  return (
    <Register
      automation={{
        on: settings?.enabled ?? false,
        revision: settings?.revision ?? 0,
        admin: user.role === "ADMIN",
      }}
      selected={service}
      key={service || "all"}
      today={indiaDay()}
      enabled={
        settings?.enabled === true && process.env.HOSTING_REMINDERS !== "off"
      }
      reminders={process.env.HOSTING_REMINDERS !== "off"}
      projects={projects.map((p) => ({
        id: p.id,
        label: p.name + " · " + (p.client.companyName || p.client.name),
        email: p.client.contactEmail || "",
      }))}
      rows={rows.map((r) => ({
        id: r.id,
        projectId: r.projectId,
        revision: r.revision,
        config: serviceSchema.parse(r.config),
        invoices: r.events.flatMap((e) => (e.invoice ? [e.invoice] : [])),
      }))}
      events={events.map((e) => {
        const detail = e.details as Record<string, unknown>;
        return {
          id: e.id,
          service: e.serviceId,
          invoice: e.invoiceId,
          label: e.invoice?.invoiceNumber || "",
          kind: e.kind,
          status: e.status,
          when: e.createdAt.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
          }),
          info: [
            detail.subject,
            detail.to,
            detail.cc ? "CC " + detail.cc : "",
            detail.bcc && user.role === "ADMIN" ? "BCC " + detail.bcc : "",
            detail.expires,
            detail.end,
          ]
            .filter(Boolean)
            .join(" · "),
        };
      })}
    />
  );
}
