import PDFDocument from "pdfkit";
import { join } from "node:path";
import { clauses, type Agreement } from "./sla";

export function slaPdf(a: Agreement, ref: string, preview: boolean) {
  const t = a.terms;
  const d = new PDFDocument({
    size: "A4",
    margin: 0,
    bufferPages: true,
    info: { Title: "Hosting SLA " + ref },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    d.on("data", (b) => chunks.push(b));
    d.on("error", reject);
    d.on("end", () => resolve(Buffer.concat(chunks)));
  });
  for (const face of ["400Regular", "700Bold"])
    d.registerFont(
      face[0],
      join(
        process.cwd(),
        "node_modules/@expo-google-fonts/inter",
        face,
        "Inter_" + face + ".ttf",
      ),
    );
  const dark = "#191920",
    red = "#c81940",
    gray = "#4e5362";
  const label = (
    s: string,
    x: number,
    y: number,
    size = 10,
    width = 511,
    color = dark,
    bold = false,
  ) =>
    d
      .font(bold ? "7" : "4")
      .fontSize(size)
      .fillColor(color)
      .text(s, x, y, { width, lineGap: 2 });
  const date = (s: string) =>
    new Date(s).toLocaleDateString("en-GB", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  let y = 0;
  function header() {
    d.rect(0, 0, 596, 75).fill(dark).rect(0, 0, 6, 75).fill(red);
    d.image(join(process.cwd(), "public/invoice-logo.png"), 40, 22, {
      width: 148,
    });
    label("Hosting service level agreement", 260, 20, 17, 330, "white", true);
    label(
      (preview ? "DRAFT" : "UNSIGNED") + "    /    " + ref,
      260,
      46,
      9,
      290,
      "#dedfe6",
    );
    y = 97;
  }
  function fit(h: number) {
    if (y + h > 775) {
      d.addPage();
      header();
    }
  }
  function section(title: string, value: string) {
    const height = d
      .font("4")
      .fontSize(10)
      .heightOfString(value, { width: 511, lineGap: 2 });
    fit(height + 42);
    label(title, 42, y, 10, 511, red, true);
    label(value, 42, y + 18, 10, 511, gray);
    y += height + 35;
  }
  header();
  section(
    "Service provider and client",
    "Provider: " + a.provider + "\nClient: " + a.client,
  );
  section(
    "Covered service",
    a.project +
      "  /  " +
      t.service +
      (a.invoice ? "  /  Invoice " + a.invoice : ""),
  );
  fit(100);
  d.rect(42, y, 511, 53).fill("#f1f3f8");
  label("COVERAGE  /  INCLUSIVE", 54, y + 9, 8, 300, gray, true);
  label(date(t.start) + "  –  " + date(a.end), 54, y + 24, 13, 310, dark, true);
  label("MONTHLY UPTIME TARGET", 380, y + 9, 8, 170, gray, true);
  label(t.uptime + "%", 380, y + 24, 13, 160, dark, true);
  y += 72;
  Object.entries(clauses).forEach(([key, title], i) => {
    // Reserve space for the signature block beside the final commitments.
    if (key === "remedy" || key === "renewal") {
      const values = key === "remedy" ? [t.remedy, t.renewal] : [t.renewal];
      const remaining = values.reduce(
        (total, value) =>
          total +
          35 +
          d
            .font("4")
            .fontSize(10)
            .heightOfString(value, { width: 511, lineGap: 2 }),
        115,
      );
      if (remaining <= 678) fit(remaining);
    }
    section("0" + (i + 1) + "    " + title, t[key as keyof typeof clauses]);
  });
  fit(115);
  label("Acceptance", 42, y, 12, 500, dark, true);
  label(
    "By signing below, both parties agree to the service levels and terms above.",
    42,
    y + 22,
    10,
    511,
    gray,
  );
  for (const [x, party] of [
    [42, "Provider"],
    [315, "Client"],
  ] as const) {
    d.rect(x, y + 84, 238, 0.7).fill(gray);
    label(party + "  /  Name, signature and date", x, y + 91, 9, 240, gray);
  }
  const pages = d.bufferedPageRange().count;
  for (let i = 0; i < pages; i++) {
    d.switchToPage(i);
    d.rect(42, 789, 511, 0.6).fill("#d3d6df");
    label("HOSTING SLA    /    " + ref, 42, 801, 9, 390, gray, true);
    label(i + 1 + "  /  " + pages, 505, 801, 9, 50, gray);
  }
  d.end();
  return result;
}
