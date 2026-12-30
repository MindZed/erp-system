import {states,type GST} from "./gst";
import PDFDocument from "pdfkit";
import { toWords } from "number-to-words";
import { join } from "node:path";
import type { Snapshot } from "./documents";
import { paymentState, minor } from "./status";

function words(n: number): string {
  if (n < 100000) return toWords(n);
  const [scale, label] =
    n >= 10000000
      ? ([10000000, "crore"] as const)
      : ([100000, "lakh"] as const);
  return (
    words(Math.floor(n / scale)) +
    " " +
    label +
    (n % scale ? " " + words(n % scale) : "")
  );
}
export async function invoicePdf(
  { invoice: i, company, today }: Snapshot,
  assets: { signature?: Buffer; seal?: Buffer } = {},
) {
  const d = new PDFDocument({
    size: "A4",
    margin: 0,
    bufferPages: true,
    info: { Title: i.invoiceNumber },
  });
  const parts: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    d.on("data", (p) => parts.push(p));
    d.on("end", () => resolve(Buffer.concat(parts)));
    d.on("error", reject);
  });
  for (const name of ["400Regular", "600SemiBold", "700Bold"])
    d.registerFont(
      name[0],
      join(
        process.cwd(),
        "node_modules/@expo-google-fonts/inter",
        name,
        "Inter_" + name + ".ttf",
      ),
    );
  const ink = "#191920",
    muted = "#565969",
    red = "#ca1639",
    green = "#067052";
  const s = paymentState(i, today);
  const color =
    s.code === "PAID"
      ? green
      : s.code === "PENDING"
        ? "#995300"
        : s.code === "DRAFT"
          ? muted
          : red;
  const date = (v: Date | string | null) =>
    v
      ? new Date(v).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        })
      : "—";
  const money = (n: number) =>
    n.toLocaleString("en-IN", {
      style: "currency",
      currency: i.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const box = (x: number, y: number, w: number, h: number, c: string) =>
    d.rect(x, y, w, h).fill(c);
  function text(
    x: number,
    y: number,
    v: string,
    w: number,
    size = 10,
    font = "4",
    c = ink,
    right = false,
  ) {
    d.font(font).fontSize(size).fillColor(c);
    while (size > 6 && d.widthOfString(v) > w) d.fontSize((size -= 0.25));
    d.text(v, x, y, {
      width: w,
      height: size * 1.5,
      ellipsis: true,
      align: right ? "right" : "left",
    });
  }
  const rule = (y: number) => box(38, y, 519, 0.65, "#DFE0E7");
  const label = (x: number, y: number, v: string) =>
    text(x, y, v, 225, 8, "7", muted);
  const voided = s.code === "CANCELLED";
  const paid = s.code === "PAID";
  const status =
    s.caption.toUpperCase() +
    (s.days > 0 && s.code === "OVERDUE" ? " • " + s.days + " DAYS LATE" : "");
  function top() {
    box(0, 0, 596, 92, ink);
    box(0, 0, 6, 92, "#fc2145");
    d.image(join(process.cwd(), "public/invoice-logo.png"), 37, 26, {
      fit: [180, 42],
    });
    text(
      242,
      18,
      i.gstEnabled ? "Tax invoice" : "Invoice",
      315,
      26,
      "7",
      "#ffffff",
      true,
    );
    text(242, 55, i.invoiceNumber, 315, 11, "6", "#ffffff", true);
    box(0, 92, 596, 26, "#f6f6f8");
    text(
      38,
      100,
      voided || s.code === "DRAFT"
        ? "NOT FOR PAYMENT"
        : "AS OF " + date(today).toUpperCase(),
      200,
      8,
      "7",
      muted,
    );
    text(239, 100, status, 318, 9, "7", color, true);
  }
  top();
  function party(
    x: number,
    title: string,
    name: string,
    address: string | null,
    gst: string | null,
  ) {
    label(x, 139, title);
    const block = (value: string, y: number, size: number, font: string) => {
      d.font(font)
        .fontSize(size)
        .fillColor(font === "7" ? ink : muted);
      const opt = { width: 238, lineGap: 2 };
      const h = d.heightOfString(value, opt);
      d.text(value, x, y, opt);
      return y + h + 4;
    };
    let y = block(name, 154, 13, "7");
    if (address) y = block(address, y, 9, "4");
    if (gst) y = block("GSTIN  " + gst, y, 9, "4");
    else if (x !== 38 && i.gstEnabled && i.gstDetails && !(i.gstDetails as GST).registered) y = block("Unregistered recipient", y, 9, "4");
    return y;
  }
  let y =
    Math.max(
      party(38, "FROM", company.companyName, company.address, company.taxId),
      party(
        317,
        "BILL TO",
        i.client.companyName || i.client.name,
        i.client.address,
        i.client.gstId,
      ),
      192,
    ) + 8;
  rule(y);
  for (const [x, k, v, w] of [
    [38, "INVOICE DATE", date(i.issueDate), 121],
    [
      173,
      paid ? "PAID ON" : "DUE DATE",
      date(paid ? i.paidAt : i.dueDate),
      122,
    ],
    [308, "PROJECT", i.project.name, 163],
    [487, "CURRENCY", i.currency, 70],
  ] as const) {
    label(x, y + 12, k);
    text(x, y + 28, v, w, 10, "6");
  }
  y += 58;
  const gst = i.gstEnabled ? i.gstDetails as GST | null : null;
  if(gst) {
    text(38,y,"Place of supply: "+states[gst.state]+" ("+gst.state+")",335,9,"6");
    text(380,y,"Reverse charge: "+(gst.reverse?"Yes":"No"),176,9,"6",ink,true);
    y+=24;
  }
  function more() {
    d.addPage();
    top();
    y = 141;
  }
  function table() {
    box(38, y, 519, 27, ink);
    text(49, y + 8, "SERVICE / ITEM", 225, 8, "7", "#ffffff");
    for (const [x, w, name] of [
      [275, 56, "QTY"],
      [336, 92, "RATE"],
      [433, 112, "AMOUNT"],
    ] as const)
      text(x, y + 8, name, w, 8, "7", "#ffffff", true);
    y += 27;
  }
  if (y > 690) more();
  table();
  const rows = [
    ...i.tasks.map((t) => ({
      description: t.name,
      quantity: 1,
      unitPrice: t.price ?? 0,
      amount: t.price ?? 0,
    })),
    ...i.lineItems,
  ];
  function wrapped(value: string, width: number, size = 10) {
    const lines: string[] = [];
    d.font("4").fontSize(size);
    for (const para of value.split("\n")) {
      let row = "";
      for (const word of para.split(/\s+/)) {
        if (row && d.widthOfString(row + " " + word) > width) {
          lines.push(row);
          row = "";
        }
        for (const ch of (row ? " " : "") + word) {
          if (d.widthOfString(row + ch) > width) {
            lines.push(row);
            row = "";
          }
          row += ch;
        }
      }
      lines.push(row);
    }
    return lines;
  }
  for (const row of rows) {
    const code = gst?.codes.find(c=>c.item===row.description.trim())?.code;
    const lines = wrapped(row.description+(code?"\nHSN/SAC  "+code:""), 218);
    for (let k = 0; k < lines.length; k += 30) {
      const group = lines.slice(k, k + 30),
        h = 22 + group.length * 14;
      if (y + h > 752) {
        more();
        table();
      }
      group.forEach((l, j) => text(49, y + 11 + j * 14, l, 220));
      if (k === 0) {
        text(275, y + 11, String(row.quantity), 56, 10, "4", ink, true);
        text(336, y + 11, money(row.unitPrice), 92, 10, "4", ink, true);
        text(433, y + 11, money(row.amount), 112, 10, "6", ink, true);
      }
      y += h;
      rule(y);
    }
  }
  const totals: [string, number][] = [["Subtotal", i.subtotal]];
  if (i.discountAmount) totals.push(["Discount", -i.discountAmount]);
  if (i.gstEnabled) totals.push(["Taxable value",i.subtotal-i.discountAmount]);
  if (i.gstEnabled && i.taxType === "CGST_SGST")
    totals.push(
      ["CGST  " + i.cgstRate + "%", i.cgstAmount],
      ["SGST  " + i.sgstRate + "%", i.sgstAmount],
    );
  if (i.gstEnabled && i.taxType === "IGST")
    totals.push(["IGST  " + i.igstRate + "%", i.igstAmount]);
  totals.push(["Invoice total", i.totalAmount]);
  if (i.amountPaid) totals.push(["Payment received", i.amountPaid]);
  const h = totals.length * 20 + 84;
  if (y + h + 145 > 758) more();
  y += 14;
  label(38, y, "INVOICE TOTAL IN WORDS");
  const cents = minor(i.totalAmount);
  const phrase =
    i.currency === "INR"
      ? words(Math.floor(cents / 100)) +
        " Indian rupees" +
        (cents % 100 ? " and " + toWords(cents % 100) + " paise" : "") +
        " only"
      : toWords(Math.floor(cents / 100)) +
        " and " +
        String(cents % 100).padStart(2, "0") +
        "/100 " +
        i.currency;
  wrapped(phrase[0].toUpperCase() + phrase.slice(1), 234).forEach((l, k) =>
    text(38, y + 18 + 14 * k, l, 235),
  );
  totals.forEach(([k, n], j) => {
    text(307, y + 20 * j, k, 121, 9.5, "6", muted);
    text(432, y + 20 * j, money(n), 113, 10, "6", ink, true);
  });
  y += totals.length * 20 + 4;
  box(38, y, 167, 36, color);
  text(49, y + 11, s.label.toUpperCase(), 145, 11, "7", "#ffffff");
  box(297, y, 260, 36, paid ? "#e7f6ef" : "#fff1f3");
  box(297, y, 3, 36, color);
  text(
    310,
    y + 12,
    voided ? "VOID" : s.code === "DRAFT" ? "DRAFT TOTAL" : "BALANCE DUE",
    90,
    8,
    "7",
    color,
  );
  text(400, y + 8, money(voided ? 0 : s.balance), 145, 16, "7", color, true);
  y += 49;
  rule(y);
  y += 12;
  const bank =
    (i.currency === "INR"
      ? company.bankDetails
      : company.intlBankDetails || company.bankDetails) || "";
  const fields = bank.split(":").map((v) => v.trim());
  label(
    38,
    y,
    paid ? "PAYMENT DETAILS" : voided ? "VOID REASON" : "BANK TRANSFER",
  );
  const payment = i.payments[0];
  const detail = voided
    ? i.cancelReason || "Cancelled"
    : paid && payment
      ? i.payments
          .slice(0, 3)
          .map(
            (p) =>
              date(p.paymentDate) +
              "   " +
              money(p.amount) +
              "   " +
              p.method.replaceAll("_", " ") +
              "\n" +
              (p.reference || ""),
          )
          .join("\n")
      : fields.length >= 3 && fields[1].match(/^\d+$/)
        ? [
            company.companyName,
            fields[0],
            "Account no.   " + fields[1],
            "IFSC   " + fields[2],
          ].join("\n")
        : bank;
  const bankLines = wrapped(detail, 268, 9.5);
  bankLines
    .slice(0, 7)
    .forEach((l, j) => text(38, y + 18 + 14 * j, l, 270, 9.5));
  if (!voided && s.code !== "DRAFT") {
    if (assets.seal) d.image(assets.seal, 315, y, { fit: [94, 94] });
    if (assets.signature) d.image(assets.signature, 422, y, { fit: [134, 64] });
    box(424, y + 67, 133, 0.6, "#DFE0E7");
    text(415, y + 74, "M. A. K. Jillani", 142, 10, "7", ink, true);
    text(415, y + 89, "Authorized signatory", 142, 8.5, "4", muted, true);
  }
  y += 108;
  function section(title: string, lines: string[]) {
    if (y + 33 > 761) more();
    label(38, y, title);
    y += 18;
    for (const l of lines) {
      if (y > 746) more();
      text(38, y, l, 518, 9);
      y += 15;
    }
    y += 12;
  }
  if (bankLines.length > 7) section("CONTINUED", bankLines.slice(7));
  if (i.payments.length && (!paid || i.payments.length > 3))
    section(
      "PAYMENT HISTORY",
      i.payments.flatMap((p) =>
        wrapped(
          [
            date(p.paymentDate),
            money(p.amount),
            p.method.replaceAll("_", " "),
            p.reference,
          ]
            .filter(Boolean)
            .join("   /   "),
          514,
          9,
        ),
      ),
    );
  if (i.notes) section("NOTES", wrapped(i.notes, 514, 9));
  const count = d.bufferedPageRange().count;
  for (let page = 0; page < count; page++) {
    d.switchToPage(page);
    rule(766);
    text(38, 783, "hello@mindzed.tech    /    +91 6290509865", 340, 10, "6");
    text(415, 783, "mindzed.tech", 142, 10, "7", red, true);
    text(38, 805, i.invoiceNumber, 300, 8, "6", muted);
    text(420, 805, page + 1 + " / " + count, 137, 8, "6", muted, true);
  }
  d.end();
  return result;
}
