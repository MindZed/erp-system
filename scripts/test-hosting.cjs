/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({
  module: "commonjs",
  moduleResolution: "node",
});
require("ts-node/register/transpile-only");
const { lastDay, slaInput, clauses } = require("../src/lib/billing/sla");
const { slaPdf } = require("../src/lib/billing/sla-pdf");
const {
  serviceSchema,
  shift,
  status,
  nextTerm,
  validRecipients,
  renewalData,
} = require("../src/lib/billing/hosting");
const { renewals } = require("../src/lib/billing/renewals");
const { deliver, dispatch } = require("../src/lib/billing/delivery");

test("HTML dispatch preserves edits, recipients and all selected PDFs", async (t) => {
  const oldKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "re_fake";
  let sent;
  t.mock.method(global, "fetch", async (_, request) => {
    sent = JSON.parse(request.body);
    return Response.json({id:"simulated"});
  });
  const attachments = ["Invoice","Receipt","SLA"].map(label => ({
    label, filename:label+".pdf", content:Buffer.from("%PDF-"+label)
  }));
  try {
    await dispatch({
      to:"a@example.test",cc:"b@example.test",bcc:"c@example.test",
      subject:"Invoice & receipt",text:"Edited <message>",attachments
    },randomUUID());
    assert.deepEqual(sent.to,["a@example.test"]);
    assert.deepEqual(sent.cc,["b@example.test"]);
    assert.deepEqual(sent.bcc,["c@example.test"]);
    assert.equal(sent.text,"Edited <message>");
    assert.match(sent.html,/Edited &lt;message&gt;/);
    assert.match(sent.html,/ATTACHMENTS \(3\)/);
    assert.deepEqual(sent.attachments.map(a=>a.filename),attachments.map(a=>a.filename));
    assert.deepEqual(sent.attachments.map(a=>Buffer.from(a.content,"base64")),attachments.map(a=>a.content));
  } finally {
    if(oldKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY=oldKey;
  }
});
const plan = {
  type: "Hosting",
  plan: "Managed",
  name: "qa.example.test",
  provider: "Test provider",
  resources: "10 GB",
  price: 6000,
  cost: 1500,
  unit: "years",
  length: 1,
  start: "2027-01-01",
  notify: true,
  to: "client@example.test",
  cc: "owner@example.test",
  bcc: "billing@example.test",
  state: "Managed",
  tax: "CGST_SGST",
  rate: 18,
  autoDraft: true,
};
test("coverage is inclusive across leap days, shorter months and early renewal", () => {
  assert.equal(lastDay(plan), "2027-12-31");
  assert.equal(lastDay({ ...plan, start: "2028-02-29" }), "2029-02-28");
  assert.equal(
    lastDay({ ...plan, start: "2028-01-31", unit: "months" }),
    "2028-02-29",
  );
  assert.equal(lastDay({ ...plan, length: 1, unit: "days" }), plan.start);
  assert.equal(status(plan, "2026-12-01"), "Scheduled");
  assert.equal(status(plan, "2027-12-31"), "Expiring");
  assert.equal(status(nextTerm(plan), "2027-12-25"), "Active");
  assert.equal(status(plan, "2028-01-01"), "Expired");
  assert.equal(renewalData(plan).totalAmount, 7080);
  assert.equal(renewalData({ ...plan, tax: "IGST" }).igstAmount, 1080);
  assert.equal(renewalData({ ...plan, tax: "NONE" }).totalAmount, 6000);
});
test("reject ambiguous tax, invalid periods and duplicate or injected recipients", () => {
  assert(serviceSchema.safeParse(plan).success);
  for (const patch of [
    { length: 0 },
    { length: 1.5 },
    { tax: "Review" },
    { price: -1 },
    { start: "2026-02-29" },
    { notify: true, to: "" },
  ])
    assert(!serviceSchema.safeParse({ ...plan, ...patch }).success);
  assert(!validRecipients({ ...plan, cc: plan.to.toUpperCase() }));
  assert(
    !validRecipients({
      ...plan,
      bcc: "a@example.test\nBcc: other@example.test",
    }),
  );
});
test("independent SLA with mandatory commitments renders an A4 PDF", async () => {
  const terms = slaInput.parse({
    ...plan,
    projectId: "example",
    invoiceId: "",
    service: plan.name,
    uptime: 99.9,
    ...Object.fromEntries(
      Object.keys(clauses).map((k) => [k, "Example service term. ".repeat(14)]),
    ),
  });
  assert(!slaInput.safeParse({ ...terms, uptime: 101 }).success);
  const bytes = await slaPdf(
    {
      client: "Test",
      provider: "Agency",
      project: "Example",
      terms,
      end: lastDay(terms),
      invoice: "",
    },
    "qa",
    true,
  );
  assert.match(bytes.toString("latin1"), /MediaBox \[0 0 595\.28 841\.89\]/);
  assert(bytes.toString("latin1").split("/Type /Page\n").length >= 3);
});
const local =
  process.env.DATABASE_URL ===
  "postgresql://planner@127.0.0.1:54993/releasecheck";
test(
  "concurrent renewals, opt-in, expiry, delivery failures and one draft per term",
  { skip: !local },
  async () => {
    const { PrismaClient } = require("@prisma/client");
    const db = new PrismaClient();
    try {
      const project = await db.project.findFirstOrThrow({
        where: { manager: { role: "MANAGER", isActive: true } },
      });
      const config = { ...plan, name: randomUUID() + ".example.test" };
      const expires = lastDay(config);
      const row = await db.hostingService.create({
        data: { config, expires, projectId: project.id },
      });
      const onlyThis = db.$extends({
        query: {
          hostingService: {
            findMany({ args, query }) {
              args.where = { id: row.id };
              return query(args);
            },
          },
        },
      });
      const sent = [];
      const run = (n) =>
        renewals(onlyThis, new Date(shift(expires, -n)), async (letter) => {
          sent.push(letter);
          if (n === 7) throw Error("Test failure");
          return "mock";
        });
      await db.clientEmailSettings.upsert({
        where: { id: 1 },
        create: { id: 1 },
        update: { enabled: false },
      });
      await run(31);
      await run(30);
      assert.equal(sent.length, 0);
      await db.clientEmailSettings.update({
        where: { id: 1 },
        data: { enabled: true },
      });
      await Promise.all([run(30), run(30)]);
      for (const day of [29, 15, 7, 7, 1, 0, -1, -2]) await run(day);
      assert.equal(sent.length, 5);
      assert(
        sent.every(
          (m) =>
            m.to === plan.to &&
            m.cc === plan.cc &&
            m.bcc === plan.bcc &&
            !m.text.includes(plan.provider),
        ),
      );
      const events = await db.hostingEvent.findMany({
        where: { serviceId: row.id },
        include: { invoice: true },
      });
      assert.equal(events.filter((e) => e.invoice).length, 1);
      assert.equal(events.find((e) => e.invoice).invoice.status, "DRAFT");
      assert.equal(events.find((e) => e.invoice).invoice.totalAmount, 7080);
      assert.equal(events.filter((e) => e.status === "Unconfirmed").length, 1);
      const admins = await db.user.count({
        where: { role: "ADMIN", isActive: true },
      });
      assert.equal(
        await db.notification.count({
          where: { link: "/dashboard/hosting?service=" + row.id },
        }),
        (admins + 1) * 7,
      );
      for (const patch of [
        { state: "Suspended" },
        { state: "Cancelled" },
        { notify: false, autoDraft: false },
      ]) {
        await db.hostingService.update({
          where: { id: row.id },
          data: {
            expires: lastDay({ ...config, start: shift(config.start, 365) }),
            config: { ...config, ...patch, start: shift(config.start, 365) },
          },
        });
        await run(-336);
      }
      assert.equal(sent.length, 5);
      const key = {
        id: "mail-" + randomUUID(),
        actor: "QA",
        kind: "Invoice email",
      };
      const letter = {
        ...plan,
        subject: "QA",
        text: "QA",
        attachments: [{ filename: "qa.pdf", label:"Invoice", content: Buffer.from("%PDF") }],
      };
      const send = async (m) => {
        assert.deepEqual(m.attachments, letter.attachments);
        return "fake";
      };
      assert.equal(await deliver(db, key, letter, send), "Accepted");
      assert.equal(await deliver(db, key, letter, send), "Duplicate");
    } finally {
      await db.clientEmailSettings.updateMany({ data: { enabled: false } });
      await db.$disconnect();
    }
  },
);
