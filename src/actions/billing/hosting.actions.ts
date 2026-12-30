"use server";
import { auth } from "@/auth";
import db from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  serviceSchema,
  nextTerm,
  recipients,
  validRecipients,
} from "@/lib/billing/hosting";
import { lastDay } from "@/lib/billing/sla";
import { deliver } from "@/lib/billing/delivery";
import { capture } from "@/lib/billing/documents";
import { documentBytes } from "@/lib/billing/archive";
import { readSla } from "@/lib/billing/sla-storage";
import { z } from "zod";

async function actor() {
  const user = (await auth())?.user;
  if (
    !user?.id ||
    user.mustChangePassword ||
    !["ADMIN", "MANAGER"].includes(user.role)
  )
    throw Error("Unauthorized");
  return user.id;
}
export async function saveService(input: unknown) {
  const actorId = await actor();
  const parsed = z
    .object({
      projectId: z.string().min(1),
      id: z.string(),
      revision: z.number().int(),
      renew: z.boolean(),
      config: serviceSchema,
    })
    .safeParse(input);
  if (!parsed.success)
    return {
      error:
        "Check duration, amounts and email addresses. Choose the GST treatment before enabling draft generation.",
    };
  const { id, projectId, revision, config, renew } = parsed.data;
  try {
    const result = await db.$transaction(async (tx) => {
      const prior = id
        ? await tx.hostingService.findUniqueOrThrow({
            where: { id, projectId, revision },
          })
        : null;
      const old = prior ? serviceSchema.parse(prior.config) : null;
      if (renew && (!old || old.state !== "Managed")) throw Error();
      const updated = renew ? nextTerm(old!) : config;
      if (!renew) {
        delete updated.coverageFrom;
        if (old?.coverageFrom && old.start === config.start)
          updated.coverageFrom = old.coverageFrom;
      }
      if (!serviceSchema.safeParse(updated).success) throw Error();
      const expires = lastDay(updated);
      const row = id
        ? await tx.hostingService.update({
            where: { id, revision },
            data: { config: updated, expires, revision: { increment: 1 } },
          })
        : await tx.hostingService.create({
            data: { projectId, config: updated, expires },
          });
      await tx.hostingEvent.create({
        data: {
          id: row.id + "-v" + row.revision,
          serviceId: row.id,
          kind: renew ? "Renewed" : id ? "Updated" : "Registered",
          status: updated.state,
          details: { actorId, config: updated, expires },
        },
      });
      return row.id;
    });
    revalidatePath("/dashboard/hosting");
    return { id: result };
  } catch {
    return {
      error: "Could not save. Refresh to check for changes before retrying.",
    };
  }
}
export async function sendDocument(input: unknown) {
  const userId = await actor();
  const parsed = recipients
    .extend({
      subject: z
        .string()
        .trim()
        .min(1)
        .max(180)
        .regex(/^[^\r\n]+$/),
      text: z.string().trim().min(1).max(6000),
      key: z.uuid(),
      invoiceId: z.string(),
      version: z.string(),
      file: z.string(),
      project: z.string(),
    })
    .safeParse(input);
  if (!parsed.success || !validRecipients(parsed.data))
    return "Check recipients, subject and message. Use each address only once.";
  if (!process.env.RESEND_API_KEY) return "Email is not configured.";
  const m = parsed.data;
  try {
    let content: Buffer, filename: string;
    if (m.invoiceId) {
      const doc = await db.$transaction((tx) => capture(tx, m.invoiceId), {
        isolationLevel: "RepeatableRead",
      });
      if (
        new Date(doc.snapshot.invoice.updatedAt).toISOString() !== m.version ||
        doc.snapshot.invoice.status === "DRAFT"
      )
        return "Invoice changed or still in draft. Refresh before sending.";
      const file = await documentBytes(doc);
      if (!file.saved) return "Archive the invoice in R2 before sending.";
      content = file.bytes;
      filename =
        doc.snapshot.invoice.invoiceNumber.replace(/[^a-z0-9-]/gi, "-") +
        ".pdf";
    } else {
      content = await readSla(m.project, m.file);
      filename = "SLA-" + m.file;
    }
    const result = await deliver(
      db,
      {
        id: "mail-" + m.key,
        actor: userId,
        kind: m.invoiceId ? "Invoice email" : "SLA email",
        invoiceId: m.invoiceId || undefined,
      },
      { ...m, attachment: { content, filename } },
    );
    revalidatePath("/dashboard/hosting");
    return result === "Accepted"
      ? "Accepted by Resend."
      : result === "Duplicate"
        ? "Already submitted. Check the email log."
        : "Delivery unconfirmed. Check Resend before retrying.";
  } catch {
    return "Could not confirm sending. Check the archive and Resend before retrying.";
  }
}
