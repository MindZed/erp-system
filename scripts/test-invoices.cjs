/* eslint-disable @typescript-eslint/no-require-imports -- CLI integration tests */
const assert = require("node:assert/strict");
const { test, after } = require("node:test");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({
  module: "commonjs",
  moduleResolution: "node",
});
require("ts-node/register/transpile-only");
const db = require("../src/lib/prisma").default;
const {
  paymentState,
  dayAfter,
  indiaDay,
} = require("../src/lib/billing/status");
const { settle } = require("../src/lib/billing/payment");
const { capture } = require("../src/lib/billing/documents");
const { documentBytes } = require("../src/lib/billing/archive");
const { invoicePdf } = require("../src/lib/billing/pdf");
after(() => db.$disconnect());
test("India date boundaries, due and partial payment states", () => {
  assert.equal(indiaDay(new Date("2026-12-28T18:30:00Z")), "2026-12-29");
  for (const [n, code] of [
    [1, "PENDING"],
    [0, "DUE"],
    [-1, "OVERDUE"],
  ]) {
    const i = {
      totalAmount: 100,
      amountPaid: 20,
      status: "PARTIALLY_PAID",
      dueDate: dayAfter(n),
    };
    assert.deepEqual(paymentState(i), {
      ...paymentState(i),
      balance: 80,
      code,
      partial: true,
    });
    assert.equal(paymentState({ ...i, amountPaid: 100 }).code, "PAID");
    for (const status of ["DRAFT", "CANCELLED"])
      assert.equal(paymentState({ ...i, status }).code, status);
  }
});
const local =
  process.env.DATABASE_URL ===
  "postgresql://planner@127.0.0.1:54993/releasecheck";
test(
  "A4 PDF, receipt concurrency, idempotency, settlement and R2 round trip",
  { skip: !local },
  async () => {
    const cloud = !!process.env.R2_ACCESS_KEY_ID;
    if (cloud) assert.ok(process.env.R2_PREFIX?.startsWith("qa/"));
    const user = await db.user.findFirstOrThrow({ where: { role: "ADMIN" } });
    const project = await db.project.findFirstOrThrow();
    if (!(await db.agencySettings.count()))
      await db.agencySettings.create({
        data: {
          companyName: "Mindzed Technologies",
          address: "Howrah, West Bengal",
          bankDetails: "Test Bank: 0000001234: DEMO0123456",
        },
      });
    const series = randomUUID().slice(0, 7);
    const make = (status, n) =>
      db.invoice.create({
        data: {
          clientId: project.clientId,
          projectId: project.id,
          invoiceNumber: "QA/" + series + "/" + n,
          issueDate: new Date(dayAfter(-15)),
          dueDate: new Date(dayAfter(n)),
          subtotal: 48000,
          amountPaid: 0,
          status,
          gstEnabled: true,
          cgstAmount: 4320,
          sgstAmount: 4320,
          totalAmount: 56640,
          lineItems: {
            create: [
              {
                description: "Website design",
                quantity: 1,
                unitPrice: 12000,
                amount: 12000,
              },
              {
                description: "Development",
                quantity: 1,
                unitPrice: 30000,
                amount: 30000,
              },
              {
                description: "Managed hosting",
                quantity: 12,
                unitPrice: 500,
                amount: 6000,
              },
            ],
          },
        },
      });
    const issued = await make("SENT", -7);
    const id = issued.id;
    const pay = (amount, key = randomUUID(), invoiceId = id) =>
      settle(
        db,
        { invoiceId, amount, method: "BANK_TRANSFER", reference: key },
        key,
        user.id,
        "ADMIN",
      );
    const render = async (tag) => {
      const row = await db.$transaction((tx) => capture(tx, id));
      const { bytes, saved } = await documentBytes(row);
      assert.equal(saved, cloud);
      assert.equal(bytes.subarray(0, 4).toString(), "%PDF");
      fs.writeFileSync(path.join(os.tmpdir(), "mz-" + tag + ".pdf"), bytes);
      if (saved) {
        const stored = await db.invoiceDocument.findUniqueOrThrow({
          where: { id: row.id },
        });
        assert.deepEqual((await documentBytes(stored)).bytes, bytes);
      }
      return row;
    };
    const initial = await render("overdue");
    const wide = structuredClone(initial.snapshot);
    wide.invoice.lineItems = Array.from({ length: 90 }, (_, n) => ({
      ...wide.invoice.lineItems[0],
      description:
        "Test line " +
        n +
        " with several words and a longer explanation of services",
    }));
    fs.writeFileSync(
      path.join(os.tmpdir(), "mz-long.pdf"),
      await invoicePdf(wide),
    );
    const key = randomUUID();
    await pay(10000, key);
    await pay(10000, key);
    await assert.rejects(pay(46640.01));
    await assert.rejects(pay(0.001));
    const partial = await render("partial");
    const { receiptFile, receiptPdf } = require("../src/lib/billing/receipt");
    const slip = await receiptFile(id, key);
    assert.equal(slip.bytes.subarray(0, 5).toString(), "%PDF-");
    assert.equal(slip.saved, cloud);
    assert.equal(await receiptFile("different-invoice", key), null);
    await assert.rejects(receiptPdf(partial.snapshot, "missing"));
    fs.writeFileSync(path.join(os.tmpdir(), "mz-slip.pdf"), slip.bytes);
    assert.equal(partial.snapshot.invoice.amountPaid, 10000);
    const attempts = await Promise.allSettled([pay(46640), pay(46640)]);
    assert.equal(attempts.filter((t) => t.status === "fulfilled").length, 1);
    const full = await render("paid");
    if (cloud) assert.deepEqual((await receiptFile(id, key)).bytes, slip.bytes);
    assert.equal(full.snapshot.invoice.payments.length, 2);
    assert.equal(full.snapshot.invoice.status, "PAID");
    assert.equal(
      await db.invoiceDocument.count({ where: { invoiceId: id } }),
      3,
    );
    for (const [n, status] of [
      [0, "SENT"],
      [7, "DRAFT"],
      [15, "SENT"],
      [1, "CANCELLED"],
    ]) {
      const row = await make(status, n);
      if (status !== "SENT") await assert.rejects(pay(1, randomUUID(), row.id));
    }
    console.log("Fixture", series, "R2 verified", cloud);
  },
);
