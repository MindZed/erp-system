import prisma from "../prisma";
import { extractEmailAddresses, extractPhoneNumbers } from "./contact-parser";

export interface ParsedCsvRow {
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  designation?: string;
  website?: string;
  city?: string;
  state?: string;
  categoryName?: string;
  emailContent?: string;
  whatsappMessage?: string;
  customFields: Record<string, any>;
}

export interface ImportSummary {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: string[];
}

/**
 * Parses raw CSV content (string) into structured header/rows
 * Handles commas inside quotes, multi-line values, and trims.
 */
export function parseCsvText(csvText: string): { headers: string[]; rows: string[][] } {
  const lines: string[] = [];
  let currentField = "";
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if ((char === "\r" || char === "\n") && !inQuotes) {
      if (char === "\r" && nextChar === "\n") {
        i++; // skip \n of \r\n
      }
      currentRow.push(currentField.trim());
      currentField = "";
      if (currentRow.some((val) => val.length > 0)) {
        lines.push(currentRow as any);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((val) => val.length > 0)) {
      lines.push(currentRow as any);
    }
  }

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const rawHeaders = (lines[0] as unknown as string[]).map((h) => h.trim());
  const dataRows = (lines.slice(1) as unknown as string[][]).filter((r) => r.length > 0);

  return { headers: rawHeaders, rows: dataRows };
}

/**
 * Standardizes common header variations into known field keys
 */
function normalizeHeaderName(header: string): string {
  const clean = header.toLowerCase().replace(/[^a-z0-9]/g, "");
  
  if (/^(name|fullname|leadname|contactname)$/.test(clean)) return "name";
  if (/^(firstname|fname)$/.test(clean)) return "firstName";
  if (/^(lastname|lname|surname)$/.test(clean)) return "lastName";
  if (/^(email|emailaddress|mail)$/.test(clean)) return "email";
  if (/^(phone|phonenumber|mobile|mobilenumber|whatsapp|wanumber|contact|contactno)$/.test(clean)) return "phone";
  if (/^(company|companyname|org|organization|ngo|ngoname|business|businessname)$/.test(clean)) return "companyName";
  if (/^(designation|role|title|jobtitle)$/.test(clean)) return "designation";
  if (/^(website|url|site|web)$/.test(clean)) return "website";
  if (/^(city|location)$/.test(clean)) return "city";
  if (/^(state|province)$/.test(clean)) return "state";
  if (/^(category|vertical|industry|leadcategory|sector)$/.test(clean)) return "category";
  if (/^(emailcontent|customemail|emailbody|messageemail|emailmsg|customoutreachemail|outreachemail|emailoutreach|proposalemail|emailproposal)$/.test(clean)) return "emailContent";
  if (/^(whatsappmessage|customwhatsapp|wamessage|wamsg|whatsappmsg|textmessage|customwhatsappoutreachmessage|customwhatsappoutreach|whatsappoutreach|waoutreach|proposalwhatsapp|whatsappproposal)$/.test(clean)) return "whatsappMessage";

  return header; // Preserve raw header name for customFields
}

/**
 * Maps raw CSV rows into structured ParsedCsvRow objects
 */
export function mapCsvRows(headers: string[], rawRows: string[][]): ParsedCsvRow[] {
  const normalizedHeaders = headers.map(normalizeHeaderName);

  return rawRows.map((row) => {
    let name = "";
    let firstName = "";
    let lastName = "";
    let email = "";
    let phone = "";
    let companyName = "";
    let designation = "";
    let website = "";
    let city = "";
    let state = "";
    let categoryName = "";
    let emailContent = "";
    let whatsappMessage = "";
    const customFields: Record<string, any> = {};

    headers.forEach((origHeader, idx) => {
      const val = row[idx]?.trim() || "";
      if (!val) return;

      const normKey = normalizedHeaders[idx];

      switch (normKey) {
        case "name":
          name = val;
          break;
        case "firstName":
          firstName = val;
          break;
        case "lastName":
          lastName = val;
          break;
        case "email":
          email = val.toLowerCase();
          break;
        case "phone":
          phone = val;
          break;
        case "companyName":
          companyName = val;
          break;
        case "designation":
          designation = val;
          break;
        case "website":
          website = val;
          break;
        case "city":
          city = val;
          break;
        case "state":
          state = val;
          break;
        case "category":
          categoryName = val;
          break;
        case "emailContent":
          emailContent = val;
          break;
        case "whatsappMessage":
          whatsappMessage = val;
          break;
        default:
          // Unrecognized or dynamic column -> store in customFields
          customFields[origHeader] = val;
          break;
      }
    });

    // If firstName wasn't explicitly given but full name was:
    if (!firstName && name) {
      const parts = name.split(" ");
      firstName = parts[0] || "Unknown";
      if (parts.length > 1) {
        lastName = parts.slice(1).join(" ");
      }
    } else if (!firstName) {
      firstName = companyName || "Lead";
    }

    // Smart Contact Parsing for multiple emails & phone/landlines
    const dedicatedWa =
      customFields["WhatsApp Number"] ||
      customFields["whatsapp"] ||
      customFields["whatsappNumber"] ||
      customFields["Mobile Number"] ||
      customFields["mobile"];
    const parsedPhones = extractPhoneNumbers(phone, dedicatedWa);
    const parsedEmails = extractEmailAddresses(email);

    let cleanEmail = email;
    if (parsedEmails.primary) {
      cleanEmail = parsedEmails.primary;
      if (parsedEmails.alternates.length > 0) {
        customFields.alternateEmails = parsedEmails.alternates;
        customFields.rawEmail = email;
      }
    }

    let cleanPhone = phone;
    if (parsedPhones.displayPhone || parsedPhones.primaryWhatsApp) {
      cleanPhone = parsedPhones.displayPhone || parsedPhones.primaryWhatsApp || phone;
      if (parsedPhones.landlineNumbers.length > 0) {
        customFields.landlines = parsedPhones.landlineNumbers;
      }
      if (parsedPhones.mobileNumbers.length > 1) {
        customFields.alternatePhones = parsedPhones.mobileNumbers.slice(1);
      }
      if (parsedPhones.allNumbers.length > 1) {
        customFields.rawPhone = phone;
      }
    }

    return {
      firstName,
      lastName: lastName || undefined,
      email: cleanEmail || undefined,
      phone: cleanPhone || undefined,
      companyName: companyName || undefined,
      designation: designation || undefined,
      website: website || undefined,
      city: city || undefined,
      state: state || undefined,
      categoryName: categoryName || undefined,
      emailContent: emailContent || undefined,
      whatsappMessage: whatsappMessage || undefined,
      customFields,
    };
  });
}

/**
 * Imports parsed rows into Prisma, creating or mapping LeadCategory and Leads
 */
export async function importParsedLeads(
  parsedRows: ParsedCsvRow[],
  defaultCategoryId?: string,
  userId?: string
): Promise<ImportSummary> {
  const summary: ImportSummary = {
    totalRows: parsedRows.length,
    createdCount: 0,
    updatedCount: 0,
    skippedCount: 0,
    errors: [],
  };

  // Cache categories to avoid redundant queries
  const categoryCache = new Map<string, string>(); // Name/Slug -> ID
  const existingCategories = await prisma.leadCategory.findMany();
  for (const cat of existingCategories) {
    categoryCache.set(cat.name.toLowerCase(), cat.id);
    categoryCache.set(cat.slug.toLowerCase(), cat.id);
  }

  for (let i = 0; i < parsedRows.length; i++) {
    const row = parsedRows[i];
    try {
      // 1. Resolve Category
      let assignedCategoryId = defaultCategoryId || null;
      if (row.categoryName) {
        const catKey = row.categoryName.trim().toLowerCase();
        if (categoryCache.has(catKey)) {
          assignedCategoryId = categoryCache.get(catKey)!;
        } else {
          // Auto-create category with generated slug
          const baseSlug = catKey.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "category";
          let slug = baseSlug;
          let counter = 1;
          while (await prisma.leadCategory.findUnique({ where: { slug } })) {
            slug = `${baseSlug}-${counter}`;
            counter++;
          }

          const newCategory = await prisma.leadCategory.create({
            data: {
              name: row.categoryName.trim(),
              slug,
              description: `Auto-created from CSV import`,
              color: "#3b82f6",
              icon: "building",
            },
          });
          categoryCache.set(catKey, newCategory.id);
          categoryCache.set(slug, newCategory.id);
          assignedCategoryId = newCategory.id;
        }
      }

      // 2. Check for duplicate lead by Email or Phone
      let existingLead = null;
      if (row.email) {
        existingLead = await prisma.lead.findFirst({
          where: { email: { equals: row.email, mode: "insensitive" } },
        });
      }
      if (!existingLead && row.phone) {
        const cleanPhone = row.phone.replace(/[^0-9]/g, "");
        if (cleanPhone.length >= 8) {
          const last10 = cleanPhone.slice(-10);
          existingLead = await prisma.lead.findFirst({
            where: {
              OR: [{ phone: row.phone }, { phone: { endsWith: last10 } }],
            },
          });
        }
      }

      const customFieldsJson =
        Object.keys(row.customFields).length > 0 ? JSON.stringify(row.customFields) : null;

      if (existingLead) {
        // Update existing lead with imported values
        await prisma.lead.update({
          where: { id: existingLead.id },
          data: {
            categoryId: assignedCategoryId || existingLead.categoryId,
            companyName: row.companyName || existingLead.companyName,
            designation: row.designation || existingLead.designation,
            website: row.website || existingLead.website,
            city: row.city || existingLead.city,
            state: row.state || existingLead.state,
            emailContent: row.emailContent || existingLead.emailContent,
            whatsappMessage: row.whatsappMessage || existingLead.whatsappMessage,
            customFields: customFieldsJson || existingLead.customFields,
            activities: {
              create: {
                type: "NOTE",
                title: "Lead Updated via CSV Import",
                description: "Lead details and outreach messages refreshed from CSV.",
                performedById: userId || null,
              },
            },
          },
        });
        summary.updatedCount++;
      } else {
        // Create new lead
        await prisma.lead.create({
          data: {
            firstName: row.firstName,
            lastName: row.lastName || null,
            email: row.email || null,
            phone: row.phone || null,
            companyName: row.companyName || null,
            designation: row.designation || null,
            website: row.website || null,
            city: row.city || null,
            state: row.state || null,
            categoryId: assignedCategoryId,
            source: "CSV_IMPORT",
            sourceDetail: "Direct CSV Upload",
            emailContent: row.emailContent || null,
            whatsappMessage: row.whatsappMessage || null,
            customFields: customFieldsJson,
            activities: {
              create: {
                type: "NOTE",
                title: "Lead Created via CSV Import",
                description: `Imported with category: ${row.categoryName || "Default"}`,
                performedById: userId || null,
              },
            },
          },
        });
        summary.createdCount++;
      }
    } catch (rowErr: any) {
      summary.errors.push(`Row ${i + 1} (${row.firstName}): ${rowErr.message || rowErr}`);
      summary.skippedCount++;
    }
  }

  return summary;
}
