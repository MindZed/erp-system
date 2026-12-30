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
import { receiptFile } from "@/lib/billing/receipt";
import { capture, type Snapshot } from "@/lib/billing/documents";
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
      includeInvoice: z.boolean().default(true),
      receipt: z.string().max(150).default(""),
      history: z.string().max(100).default(""),
      file: z.string(),
      project: z.string(),
    })
    .safeParse(input);
  if (!parsed.success || !validRecipients(parsed.data))
    return "Check recipients, subject and message. Use each address only once.";
  if (!process.env.RESEND_API_KEY) return "Email is not configured.";
  const m = parsed.data;
  try {
    const attachments:{filename:string;content:Buffer;label:string}[]=[];
    if (m.history) {
      if(!m.invoiceId || m.receipt || m.file) return "Choose one historical invoice.";
      const prior=await db.invoiceDocument.findFirst({where:{invoiceId:m.invoiceId,id:m.history}});
      if(!prior) return "Invoice version not found.";
      const archived=await documentBytes({...prior,snapshot:prior.snapshot as unknown as Snapshot});
      if(!archived.saved) return "Archive this version before emailing it.";
      attachments.push({content:archived.bytes,filename:"Invoice-history-"+prior.id.slice(0,12)+".pdf",label:"Historical invoice"});
    } else if (m.invoiceId) {
      const doc=await db.$transaction(tx=>capture(tx,m.invoiceId),{isolationLevel:"RepeatableRead"});
      const i=doc.snapshot.invoice;
      if(new Date(i.updatedAt).toISOString()!==m.version || i.status==="DRAFT")
        return "Invoice changed or still in draft. Refresh before sending.";
      if(m.includeInvoice){
        const pdf=await documentBytes(doc);
        if(!pdf.saved) return "Archive the invoice in R2 before sending.";
        attachments.push({content:pdf.bytes,filename:i.invoiceNumber.replace(/[^a-z0-9-]/gi,"-")+".pdf",
          label:i.status==="CANCELLED"?"Void invoice":i.gstEnabled?"Tax invoice":"Invoice"});
      }
      if(m.receipt){
        if(!i.payments.some(p=>p.id===m.receipt)) return "Payment does not belong to this invoice.";
        const slip=await receiptFile(m.invoiceId,m.receipt);
        if(!slip?.saved) return "Receipt unavailable. Check the payment and R2 archive.";
        attachments.push({content:slip.bytes,filename:slip.filename,label:"Payment receipt"});
      }
      if(m.file && (m.project!==i.projectId || i.status==="CANCELLED")) return "Select an SLA from this project.";
    } else if(m.receipt) return "Invoice required.";
    if(m.file) attachments.push({content:await readSla(m.project,m.file),filename:"SLA-"+m.file,label:"Service level agreement"});
    if(!attachments.length) return "Select at least one document.";
    if(attachments.reduce((n,a)=>n+a.content.length,0)>24*1024*1024) return "Attachments too large. Send fewer PDFs.";
    const result = await deliver(
      db,
      {
        id: "mail-" + m.key,
        actor: userId,
        kind: attachments.length>1 ? "Billing documents email" : m.receipt
          ? "Receipt email"
          : m.history
            ? "Historical invoice email"
            : m.invoiceId && m.includeInvoice
              ? "Invoice email"
              : "SLA email",
        invoiceId: m.invoiceId || undefined,
      },
      { ...m, attachments },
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

export async function setClientEmails(enabled: boolean, revision: number) {
  const userId = await actor();
  if (typeof enabled !== "boolean" || !Number.isSafeInteger(revision))
    throw Error("Invalid settings");
  const changed = await db.$transaction(async (tx) => {
    const admin = await tx.user.findFirst({
      where: {
        id: userId,
        isActive: true,
        role: "ADMIN",
        mustChangePassword: false,
      },
    });
    if (!admin) throw Error("Administrator required");
    await tx.clientEmailSettings.upsert({
      where: { id: 1 },
      create: { id: 1 },
      update: {},
    });
    const update = await tx.clientEmailSettings.updateMany({
      where: { id: 1, revision },
      data: { enabled, revision: { increment: 1 } },
    });
    if (!update.count) return false;
    await tx.auditLog.create({
      data: {
        userId,
        userRole: "ADMIN",
        action: "CLIENT_RENEWAL_EMAILS",
        targetId: "global",
        details: enabled ? "Enabled" : "Disabled",
      },
    });
    return true;
  });
  revalidatePath("/dashboard/hosting");
  return changed
    ? "Saved. Scheduled client emails are " + (enabled ? "on." : "off.")
    : "Another admin changed the setting. Review the refreshed value.";
}
