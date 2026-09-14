// scripts/clean-leads-contacts.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function extractEmailAddresses(raw) {
  if (!raw || typeof raw !== "string") {
    return { primary: null, alternates: [], all: [] };
  }

  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
  const matches = raw.match(emailRegex);

  if (!matches || matches.length === 0) {
    const trimmed = raw.trim().toLowerCase();
    if (trimmed.includes("@")) {
      return { primary: trimmed, alternates: [], all: [trimmed] };
    }
    return { primary: null, alternates: [], all: [] };
  }

  const uniqueEmails = [];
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

function isIndianMobile(digits) {
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return true;
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) return true;
  if (digits.length === 11 && /^0[6-9]\d{9}$/.test(digits)) return true;
  return false;
}

function toIndianE164(digits) {
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

function formatDisplayMobile(digits) {
  if (digits.length === 12 && digits.startsWith("91")) return `+91 ${digits.slice(2)}`;
  if (digits.length === 10) return `+91 ${digits}`;
  return digits;
}

function extractPhoneNumbers(rawPhone, customWhatsApp) {
  const result = {
    primaryWhatsApp: null,
    displayPhone: null,
    mobileNumbers: [],
    landlineNumbers: [],
    allNumbers: [],
  };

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
      if (!result.landlineNumbers.includes(part)) {
        result.landlineNumbers.push(part);
      }
    }
  }

  if (!result.primaryWhatsApp && result.mobileNumbers.length > 0) {
    result.primaryWhatsApp = result.mobileNumbers[0];
    result.displayPhone = formatDisplayMobile(result.primaryWhatsApp);
  }

  if (!result.displayPhone && parts.length > 0) {
    result.displayPhone = parts[0];
  }

  return result;
}

async function main() {
  console.log("Starting retroactive lead contact cleanup...");

  const leads = await prisma.lead.findMany();
  console.log(`Found ${leads.length} total leads to evaluate.`);

  let updatedCount = 0;

  for (const lead of leads) {
    let customObj = {};
    try {
      if (lead.customFields) {
        customObj = JSON.parse(lead.customFields);
      }
    } catch {}

    const rawEmail = lead.email || customObj.rawEmail || "";
    const rawPhone = lead.phone || customObj.rawPhone || "";
    const dedicatedWa = customObj["WhatsApp Number"] || customObj.whatsapp || customObj.whatsappNumber;

    const parsedEmails = extractEmailAddresses(rawEmail);
    const parsedPhones = extractPhoneNumbers(rawPhone, dedicatedWa);

    let needsUpdate = false;
    let newEmail = lead.email;
    let newPhone = lead.phone;

    // Email check
    if (parsedEmails.primary && parsedEmails.primary !== lead.email) {
      newEmail = parsedEmails.primary;
      needsUpdate = true;
    }
    if (parsedEmails.alternates.length > 0) {
      customObj.alternateEmails = parsedEmails.alternates;
      customObj.rawEmail = rawEmail;
      needsUpdate = true;
    }

    // Phone check
    const targetDisplay = parsedPhones.displayPhone || parsedPhones.primaryWhatsApp;
    if (targetDisplay && targetDisplay !== lead.phone) {
      newPhone = targetDisplay;
      needsUpdate = true;
    }
    if (parsedPhones.landlineNumbers.length > 0) {
      customObj.landlines = parsedPhones.landlineNumbers;
      needsUpdate = true;
    }
    if (parsedPhones.mobileNumbers.length > 1) {
      customObj.alternatePhones = parsedPhones.mobileNumbers.slice(1);
      needsUpdate = true;
    }
    if (parsedPhones.allNumbers.length > 1) {
      customObj.rawPhone = rawPhone;
      needsUpdate = true;
    }

    if (needsUpdate) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          email: newEmail,
          phone: newPhone,
          customFields: Object.keys(customObj).length > 0 ? JSON.stringify(customObj) : null,
        },
      });
      console.log(`Cleaned Lead ${lead.id} (${lead.firstName}):`);
      console.log(`  -> Email: ${newEmail} (Alternates: ${customObj.alternateEmails?.join(", ") || "none"})`);
      console.log(`  -> Phone: ${newPhone} (Landlines: ${customObj.landlines?.join(", ") || "none"})`);
      updatedCount++;
    }
  }

  console.log(`Cleanup finished. Updated ${updatedCount} leads.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
