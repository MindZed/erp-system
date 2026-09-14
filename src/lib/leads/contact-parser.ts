/**
 * Smart Contact Parser for MindZed ERP Leads
 * Handles multiple emails (separated by /, comma, etc.) and mixed phone/landline numbers.
 */

export interface ParsedEmails {
  primary: string | null;
  alternates: string[];
  all: string[];
}

export interface ParsedPhones {
  primaryWhatsApp: string | null; // Digits only e.g. "919434391404"
  displayPhone: string | null;     // Formatted e.g. "+91 9434391404"
  mobileNumbers: string[];        // Valid mobile numbers
  landlineNumbers: string[];      // Landline / STD numbers
  allNumbers: string[];           // All raw segments
}

/**
 * Extracts all valid email addresses from a string that may contain multiple emails.
 * e.g. "director@absk.org.in / abskburdwan@gmail.com" ->
 * { primary: "director@absk.org.in", alternates: ["abskburdwan@gmail.com"], all: [...] }
 */
export function extractEmailAddresses(raw: string | null | undefined): ParsedEmails {
  if (!raw || typeof raw !== "string") {
    return { primary: null, alternates: [], all: [] };
  }

  // Regex for standard email extraction
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
  const matches = raw.match(emailRegex);

  if (!matches || matches.length === 0) {
    const trimmed = raw.trim().toLowerCase();
    if (trimmed.includes("@")) {
      return { primary: trimmed, alternates: [], all: [trimmed] };
    }
    return { primary: null, alternates: [], all: [] };
  }

  // Normalize and deduplicate
  const uniqueEmails: string[] = [];
  for (const m of matches) {
    const normalized = m.trim().toLowerCase();
    if (!uniqueEmails.includes(normalized)) {
      uniqueEmails.push(normalized);
    }
  }

  return {
    primary: uniqueEmails[0] || null,
    alternates: uniqueEmails.slice(1),
    all: uniqueEmails,
  };
}

/**
 * Checks whether a pure digits string is a valid Indian mobile number.
 * Indian mobiles are 10 digits starting with 6, 7, 8, or 9,
 * or 12 digits starting with 91 followed by 6, 7, 8, or 9.
 */
export function isIndianMobile(digits: string): boolean {
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return true;
  }
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) {
    return true;
  }
  if (digits.length === 11 && /^0[6-9]\d{9}$/.test(digits)) {
    return true;
  }
  return false;
}

/**
 * Normalizes an Indian mobile number to the international 12-digit format "91XXXXXXXXXX"
 */
export function toIndianE164(digits: string): string {
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }
  return digits;
}

/**
 * Formats 12-digit Indian mobile for human display e.g. "+91 9434391404"
 */
export function formatDisplayMobile(digits: string): string {
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2)}`;
  }
  if (digits.length === 10) {
    return `+91 ${digits}`;
  }
  return digits;
}

/**
 * Splits and classifies multi-number strings into Mobile (WhatsApp capable) vs Landline/STD.
 * e.g. "+91 9434391404 / 0342-2662664" ->
 * primaryWhatsApp: "919434391404", landlineNumbers: ["0342-2662664"]
 */
export function extractPhoneNumbers(
  rawPhone: string | null | undefined,
  customWhatsApp?: string | null | undefined
): ParsedPhones {
  const result: ParsedPhones = {
    primaryWhatsApp: null,
    displayPhone: null,
    mobileNumbers: [],
    landlineNumbers: [],
    allNumbers: [],
  };

  // If a dedicated WhatsApp number column was explicitly provided
  if (customWhatsApp && typeof customWhatsApp === "string") {
    const waDigits = customWhatsApp.replace(/\D/g, "");
    if (isIndianMobile(waDigits)) {
      result.primaryWhatsApp = toIndianE164(waDigits);
      result.displayPhone = formatDisplayMobile(result.primaryWhatsApp);
      result.mobileNumbers.push(result.primaryWhatsApp);
    }
  }

  if (!rawPhone || typeof rawPhone !== "string") {
    return result;
  }

  // Split by common delimiters: "/", ",", ";", "|", "\n", " or ", " & "
  const parts = rawPhone
    .split(/[\/,;\n|]|\bor\b|\band\b|&/gi)
    .map((s) => s.trim())
    .filter(Boolean);

  result.allNumbers = parts;

  for (const part of parts) {
    const digits = part.replace(/\D/g, "");
    if (!digits) continue;

    if (isIndianMobile(digits)) {
      const e164 = toIndianE164(digits);
      if (!result.mobileNumbers.includes(e164)) {
        result.mobileNumbers.push(e164);
      }
    } else {
      // Landline or other non-mobile format (e.g. 0342-2662664)
      if (!result.landlineNumbers.includes(part)) {
        result.landlineNumbers.push(part);
      }
    }
  }

  // If primaryWhatsApp wasn't set by dedicated column, pick the first mobile
  if (!result.primaryWhatsApp && result.mobileNumbers.length > 0) {
    result.primaryWhatsApp = result.mobileNumbers[0];
    result.displayPhone = formatDisplayMobile(result.primaryWhatsApp);
  }

  // If no mobile number at all, use the first raw part as display
  if (!result.displayPhone && parts.length > 0) {
    result.displayPhone = parts[0];
  }

  return result;
}

/**
 * Resolves clean target contacts for a Lead, searching both standard columns
 * and parsed customFields.
 */
export function getLeadTargetContacts(lead: {
  email?: string | null;
  phone?: string | null;
  whatsappLid?: string | null;
  customFields?: string | null;
}): {
  primaryEmail: string | null;
  alternateEmails: string[];
  allEmails: string[];
  whatsAppJid: string | null; // e.g. "919434391404@s.whatsapp.net" or LID
  displayPhone: string | null;
  landlines: string[];
  alternatePhones: string[];
} {
  let customObj: Record<string, any> = {};
  try {
    if (lead.customFields) {
      customObj = JSON.parse(lead.customFields);
    }
  } catch {}

  // Parse emails
  const rawEmail = lead.email || customObj.rawEmail || "";
  const parsedEmails = extractEmailAddresses(rawEmail);

  // Combine with any pre-stored alternateEmails
  const storedAlts: string[] = Array.isArray(customObj.alternateEmails)
    ? customObj.alternateEmails
    : [];
  
  const allEmails = Array.from(
    new Set([
      ...(parsedEmails.primary ? [parsedEmails.primary] : []),
      ...parsedEmails.alternates,
      ...storedAlts,
    ])
  );

  const primaryEmail = allEmails[0] || null;
  const alternateEmails = allEmails.slice(1);

  // Parse phones
  const dedicatedWa = customObj["WhatsApp Number"] || customObj.whatsapp || customObj.whatsappNumber;
  const rawPhone = lead.phone || customObj.rawPhone || "";
  const parsedPhones = extractPhoneNumbers(rawPhone, dedicatedWa);

  // Combine stored landlines
  const storedLandlines: string[] = Array.isArray(customObj.landlines)
    ? customObj.landlines
    : [];
  const landlines = Array.from(new Set([...parsedPhones.landlineNumbers, ...storedLandlines]));

  // WhatsApp JID resolution
  let whatsAppJid: string | null = null;
  if (lead.whatsappLid) {
    whatsAppJid = lead.whatsappLid;
  } else if (parsedPhones.primaryWhatsApp) {
    whatsAppJid = `${parsedPhones.primaryWhatsApp}@s.whatsapp.net`;
  }

  return {
    primaryEmail,
    alternateEmails,
    allEmails,
    whatsAppJid,
    displayPhone: parsedPhones.displayPhone || lead.phone || null,
    landlines,
    alternatePhones: parsedPhones.mobileNumbers.slice(1),
  };
}

export { cleanInboundEmailBody } from "./email-cleaner";
