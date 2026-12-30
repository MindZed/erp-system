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
test("Billing email defaults and safe editable HTML", () => {
  const { invoiceMailDefaults, emailHtml } = require("../src/lib/billing/email-template");
  const mail = (amountPaid, dueDate, status="SENT") => invoiceMailDefaults({
    status,amountPaid,totalAmount:100,dueDate,invoiceNumber:"QA/1",gstEnabled:true
  },"INR 60","2026-12-30");
  assert.equal(mail(0,"2027-01-02").receipt,false);
  assert.match(mail(0,"2026-12-30").text,/due today/);
  assert.equal(mail(40,"2027-01-02").receipt,true);
  assert.match(mail(40,"2026-12-29").text,/INR 60 was due/);
  assert.equal(mail(0,"2026-12-29").overdue,true);
  const paid=mail(100,"2026-12-29","PAID");
  assert.equal(paid.receipt,true);
  assert.equal(paid.overdue,false);
  assert.match(paid.subject,/Tax invoice QA/);
  const html=emailHtml("A & B","Edited <script>\nThanks",["Tax invoice","Payment receipt"]);
  assert.ok(html.includes("A &amp; B") && html.includes("&lt;script&gt;<br>Thanks"));
  assert.ok(html.includes("ATTACHMENTS (2)") && !html.includes("<script>"));
});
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
test("Draft references and April financial year boundary", () => {
  const { draftNumber, financialYear, seriesPrefix } = require("../src/lib/billing/sequence");
  assert.equal(financialYear("2027-03-31"), 2026);
  assert.equal(financialYear("2027-04-01"), 2027);
  assert.equal(seriesPrefix(2026), "MZ/2627/A");
  assert.equal(seriesPrefix(2027), "MZ/2728/A");
  assert.notEqual(draftNumber(), draftNumber());
});
const local =
  process.env.DATABASE_URL ===
  "postgresql://planner@127.0.0.1:54993/releasecheck";
test("Parallel numbering and rollback", { skip: !local }, async () => {
  const {generateAtomicInvoiceNumber: next}=require("../src/lib/billing/sequence");
  const day="2091-06-01", where={year:2091};
  assert.equal(await db.invoiceSequence.findUnique({where}),null);
  try {
    await assert.rejects(db.$transaction(async tx=>{
      await next(tx,day);
      throw Error("cancel issue");
    }),/cancel issue/);
    const actual=await Promise.all(Array.from({length:6},()=>db.$transaction(tx=>next(tx,day))));
    assert.deepEqual(actual.sort(),Array.from({length:6},(_,i)=>"MZ/9192/A"+(4821+i)));
  } finally {
    await db.invoiceSequence.deleteMany({where});
  }
});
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
          gstDetails:{state:"19",gstin:"",registered:false,reverse:false,codes:[
            {item:"Website design",code:"998314"},{item:"Development",code:"998314"},{item:"Managed hosting",code:"998315"}
          ]},
          billingAddress: "Test Street, Kolkata 700001",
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
    const {checkGST}=require("../src/lib/billing/gst");
    const gst=initial.snapshot.invoice.gstDetails;
    assert.equal(checkGST(gst,"CGST_SGST","19TEST",["Website design","Managed hosting"]).state,"19");
    assert.throws(()=>checkGST(gst,"IGST","19TEST",["Website design"]));
    assert.throws(()=>checkGST(gst,"CGST_SGST","19TEST",["Other"]));
    assert.throws(()=>checkGST({...gst,registered:true},"CGST_SGST","19TEST",["Development"]));
    assert.equal(checkGST({...gst,state:"07",reverse:true},"IGST","19TEST",["Development"]).reverse,true);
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
    assert.equal(partial.snapshot.invoice.client.address,"Test Street, Kolkata 700001");
    if (cloud) {
      const {readProof,storeProof}=require("../src/lib/billing/proof");
      const bill=await make("SENT",3);
      const uuid=randomUUID();
      const withProof=file=>settle(db,{invoiceId:bill.id,amount:56640,method:"BANK_TRANSFER"},uuid,user.id,"ADMIN",file);
      await assert.rejects(withProof(new File(["bad"],"fake.pdf")));
      assert.equal(await db.invoicePayment.count({where:{invoiceId:bill.id}}),0);
      const bytes=await invoicePdf(wide);
      await withProof(new File([bytes],"proof.pdf"));
      const payment=await db.invoicePayment.findUniqueOrThrow({where:{id:uuid}});
      assert.deepEqual(await readProof(payment.proofKey),bytes);
      const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64");
      assert.deepEqual(await readProof(await storeProof(id,key,new File([image],"image.png"))),image);
      await assert.rejects(storeProof(id,key,new File([Buffer.alloc(5242881)],"large.png")));
    }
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
