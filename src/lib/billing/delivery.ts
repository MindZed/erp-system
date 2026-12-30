import { emailHtml } from "./email-template";
import { Resend } from "resend";
import type { PrismaClient } from "@prisma/client";
import { addresses, validRecipients } from "./hosting";

type Letter = {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer; label: string }[];
};
export async function dispatch(letter: Letter, id: string) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { data, error } = await resend.emails.send(
    {
      from:
        process.env.BILLING_FROM || "MindZed Technologies <hello@mindzed.tech>",
      to: addresses(letter.to),
      cc: addresses(letter.cc).length ? addresses(letter.cc) : undefined,
      bcc: addresses(letter.bcc).length ? addresses(letter.bcc) : undefined,
      subject: letter.subject,
      text: letter.text,
      html: letter.attachments?.length ? emailHtml(letter.subject,letter.text,letter.attachments.map(a=>a.label)) : undefined,
      attachments: letter.attachments?.map(({filename,content})=>({filename,content})),
    },
    { idempotencyKey: id },
  );
  if (error || !data) throw Error("Email not accepted");
  return data.id;
}
export async function deliver(
  db: PrismaClient,
  meta: {
    id: string;
    serviceId?: string;
    invoiceId?: string;
    kind: string;
    actor: string;
  },
  letter: Letter,
  send = dispatch,
) {
  if (!validRecipients(letter) || /[\r\n]/.test(letter.subject))
    throw Error("Invalid recipients or subject");
  const { actor, ...event } = meta;
  const details = {
    actor,
    to: letter.to,
    cc: letter.cc,
    bcc: letter.bcc,
    subject: letter.subject,
    attachment: letter.attachments?.map(a=>a.filename).join(", ") || "",
    attachments: letter.attachments?.map(a=>a.filename) ?? [],
  };
  const claim = await db.hostingEvent.createMany({
    data: [{ ...event, status: "Processing", details }],
    skipDuplicates: true,
  });
  if (!claim.count) return "Duplicate";
  let providerId: string;
  try {
    providerId = await send(letter, event.id);
  } catch {
    await db.hostingEvent.update({
      where: { id: event.id },
      data: { status: "Unconfirmed" },
    });
    return "Unconfirmed";
  }
  await db.hostingEvent.update({
    where: { id: event.id },
    data: { status: "Accepted", details: { ...details, providerId } },
  });
  return "Accepted";
}
