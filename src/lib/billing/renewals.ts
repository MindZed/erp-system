import type { PrismaClient } from "@prisma/client";
import { indiaDay } from "./status";
import { lastDay } from "./sla";
import {
  daysLeft,
  notice,
  offsets,
  renewalData,
  serviceSchema,
} from "./hosting";
import { generateAtomicInvoiceNumber } from "./sequence";
import { deliver, dispatch } from "./delivery";

export async function renewals(
  db: PrismaClient,
  now = new Date(),
  send = dispatch,
) {
  const day = indiaDay(now);
  const admins = await db.user.findMany({
    where: { isActive: true, role: "ADMIN" },
    select: { id: true },
  });
  const services = await db.hostingService.findMany({
    include: {
      project: {
        select: {
          clientId: true,
          manager: { select: { id: true, isActive: true, role: true } },
        },
      },
    },
  });
  let failed = 0;
  for (const row of services) {
    try {
      const t = serviceSchema.parse(row.config);
      if (t.state !== "Managed" || t.start > day) continue;
      const n = daysLeft(row.expires, day);
      const stage = n < 0 ? -1 : (offsets.filter((v) => v >= n).at(-1) ?? 30);
      if (n > 30 || lastDay(t) !== row.expires) continue;
      const base = row.id + "-" + row.expires;
      const { manager } = row.project;
      const people = new Set(admins.map((a) => a.id));
      if (manager.isActive && manager.role === "MANAGER")
        people.add(manager.id);
      const alert = async (key: string, message: string) =>
        db.notification.createMany({
          skipDuplicates: true,
          data: Array.from(people, (userId) => ({
            id: "hosting-" + base + "-" + key + "-" + userId,
            userId,
            title: t.name + " · " + t.type,
            message,
            link: "/dashboard/hosting?service=" + row.id,
          })),
        });
      await alert(
        String(stage),
        n < 0
          ? "Expired on " + row.expires
          : n === 0
            ? "Expires today"
            : "Expires on " + row.expires + " (" + n + " days left)",
      );
      if (n < 0) continue;
      if (t.autoDraft) {
        await db.$transaction(
          async (tx) => {
            const id = "draft-" + base;
            if (await tx.hostingEvent.findUnique({ where: { id } })) return;
            const current = await tx.hostingService.findUnique({
              where: { id: row.id },
            });
            if (current?.revision !== row.revision) return;
            const claimed = await tx.hostingEvent.createMany({
              skipDuplicates: true,
              data: [
                {
                  id,
                  serviceId: row.id,
                  kind: "Renewal draft",
                  status: "Created",
                  details: { end: row.expires },
                },
              ],
            });
            if (!claimed.count) return;
            const data = renewalData(t);
            const invoice = await tx.invoice.create({
              data: {
                ...data,
                invoiceNumber: await generateAtomicInvoiceNumber(tx),
                clientId: row.project.clientId,
                projectId: row.projectId,
                baseTotalAmount: data.totalAmount,
                issueDate: new Date(day),
                dueDate: new Date(row.expires),
                status: "DRAFT",
              },
            });
            await tx.hostingEvent.update({
              where: { id },
              data: { invoiceId: invoice.id },
            });
            await tx.auditLog.create({
              data: {
                userRole: "SYSTEM",
                action: "INVOICE_CREATE",
                targetId: invoice.id,
                details: "Renewal draft " + invoice.invoiceNumber,
              },
            });
          },
          { timeout: 15000 },
        );
      }
      if (
        t.notify &&
        offsets.includes(n) &&
        (await db.clientEmailSettings.findUnique({where:{id:1}}))?.enabled
      ) {
        const current = await db.hostingService.findUnique({
          where: { id: row.id },
        });
        if (current?.revision !== row.revision) continue;
        const result = await deliver(
          db,
          {
            id: "notice-" + base + "-" + n,
            serviceId: row.id,
            kind: "Renewal notice",
            actor: "SYSTEM",
          },
          { to: t.to, cc: t.cc, bcc: t.bcc, ...notice(t) },
          send,
        );
        if (result === "Unconfirmed")
          await alert(
            "failed-" + n,
            "Check the renewal email in Resend before contacting the client.",
          );
      }
    } catch {
      console.error("Hosting check failed for service", row.id);
      failed++;
    }
  }
  if (failed) throw Error("Hosting checks incomplete");
}
