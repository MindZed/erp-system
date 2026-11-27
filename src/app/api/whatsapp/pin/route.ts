import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    success: false,
    disabled: true,
    message: "WhatsApp service has been migrated to external platform.",
  });
}
