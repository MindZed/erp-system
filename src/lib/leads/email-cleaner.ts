/**
 * Inbound Email Body Cleaner
 * Strips raw MIME multipart headers, decodes quoted-printable encoding,
 * removes email client quoted history (Gmail, Outlook, Apple Mail), and cleans excess whitespace.
 */
export function cleanInboundEmailBody(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";
  let text = raw;

  // 1. If MIME multipart, extract the text/plain part first
  if (/Content-Type:\s*text\/plain/i.test(text)) {
    const plainPart = text.split(/Content-Type:\s*text\/plain[^\r\n]*/i)[1];
    if (plainPart) {
      // Find the end of this MIME section (either next boundary or end)
      const boundaryMatch = plainPart.split(/\r?\n--[a-zA-Z0-9_-]+/)[0];
      // Strip any MIME headers within this part (separated by double newline)
      const headerSplit = boundaryMatch.split(/\r?\n\r?\n/);
      if (headerSplit.length > 1) {
        text = headerSplit.slice(1).join("\n\n");
      } else {
        text = boundaryMatch;
      }
    }
  } else if (/Content-Type:\s*text\/html/i.test(text) && !text.includes("Content-Type: text/plain")) {
    // If only HTML exists in MIME, strip tags
    const htmlPart = text.split(/Content-Type:\s*text\/html[^\r\n]*/i)[1];
    if (htmlPart) {
      const boundaryMatch = htmlPart.split(/\r?\n--[a-zA-Z0-9_-]+/)[0];
      const headerSplit = boundaryMatch.split(/\r?\n\r?\n/);
      const rawHtml = headerSplit.length > 1 ? headerSplit.slice(1).join("\n\n") : boundaryMatch;
      text = rawHtml
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
        .replace(/<[^>]+>/g, "");
    }
  }

  // 2. Decode Quoted-Printable if present
  // Soft line breaks (=\r\n or =\n)
  text = text.replace(/=\r?\n/g, "");
  // Quoted printable hex sequences (=E2=80=AF, =3D, =C2=A0, etc.)
  try {
    text = text.replace(/((?:=[0-9A-Fa-f]{2})+)/g, (match) => {
      const hexParts = match.split("=").filter(Boolean);
      const buf = Buffer.from(hexParts.map((h) => parseInt(h, 16)));
      return buf.toString("utf-8");
    });
  } catch {
    // fallback if buffer conversion fails
  }

  // Decode common HTML entities if present
  text = text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  // 3. Strip quoted reply headers and message chains
  // Gmail / Apple Mail / Standard: 'On <date>, ... wrote:'
  text = text.replace(/\r?\n\s*On\s+[\s\S]+?wrote:\s*[\s\S]*$/i, "");
  // Outlook style
  text = text.replace(/\r?\n\s*-+\s*Original Message\s*-+[\s\S]*$/i, "");
  // Underscore separators (often in Outlook / Yahoo)
  text = text.replace(/\r?\n\s*_{20,}[\s\S]*$/i, "");
  // Outlook web style headers
  text = text.replace(/\r?\n\s*From:\s*.+?\r?\nSent:\s*.+?\r?\nTo:\s*[\s\S]*$/i, "");
  text = text.replace(/\r?\n\s*From:\s*.+?\r?\nDate:\s*.+?\r?\nTo:\s*[\s\S]*$/i, "");

  // 4. Strip trailing MIME boundary tags that might remain
  text = text.replace(/--[a-zA-Z0-9_-]+--?\s*$/g, "");

  // 5. Strip any trailing blockquote lines (lines starting with >)
  const lines = text.split(/\r?\n/);
  const cleanLines: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*>/.test(line)) {
      const remaining = lines.slice(i);
      const quoteCount = remaining.filter((l) => /^\s*>/.test(l) || !l.trim()).length;
      if (quoteCount / remaining.length > 0.7) {
        break; // Stop including anything further
      }
    }
    cleanLines.push(line);
  }
  text = cleanLines.join("\n");

  return text.trim();
}
