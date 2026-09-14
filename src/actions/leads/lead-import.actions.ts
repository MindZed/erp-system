"use server";

import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { parseCsvText, mapCsvRows, importParsedLeads, ImportSummary } from "@/lib/leads/csv-importer";

const checkManagerAuth = async () => {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    throw new Error("Unauthorized: Lead management requires Manager or Admin access.");
  }
  return user;
};

/**
 * Parses raw CSV content and returns preview rows for UI validation before import
 */
export async function previewCsvData(csvContent: string) {
  await checkManagerAuth();

  if (!csvContent || csvContent.trim().length === 0) {
    throw new Error("CSV file content is empty.");
  }

  const { headers, rows } = parseCsvText(csvContent);
  if (headers.length === 0) {
    throw new Error("Could not detect any headers in the CSV file.");
  }

  const mapped = mapCsvRows(headers, rows.slice(0, 5));

  return {
    headers,
    totalRows: rows.length,
    preview: mapped,
    recognizedFields: {
      hasName: headers.some((h) => /name/i.test(h)),
      hasEmail: headers.some((h) => /email|mail/i.test(h)),
      hasPhone: headers.some((h) => /phone|mobile|whatsapp/i.test(h)),
      hasCategory: headers.some((h) => /category|vertical|sector|industry/i.test(h)),
      hasEmailContent: headers.some((h) => /email(content|body|msg)/i.test(h)),
      hasWhatsappMessage: headers.some((h) => /whatsapp(message|msg)|text/i.test(h)),
    },
  };
}

/**
 * Executes full CSV import
 */
export async function importLeadsFromCsv(
  csvContent: string,
  defaultCategoryId?: string
): Promise<ImportSummary> {
  const user = await checkManagerAuth();

  if (!csvContent || csvContent.trim().length === 0) {
    throw new Error("CSV content is empty.");
  }

  const { headers, rows } = parseCsvText(csvContent);
  if (headers.length === 0) {
    throw new Error("No headers found in CSV.");
  }

  const mappedRows = mapCsvRows(headers, rows);
  const result = await importParsedLeads(mappedRows, defaultCategoryId, user.id);

  revalidatePath("/dashboard/leads");
  return result;
}
