import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    connected: false,
    disabled: true,
    message: "WhatsApp service has been migrated to external platform.",
  });
}
