import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import QRCode from "qrcode";

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Dynamically import to avoid running Baileys in edge routes if Next.js tries to
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getConnectionStatus } = require("@/lib/whatsapp/wa-client");
    const status = getConnectionStatus();

    let qrCodeBase64 = null;
    if (status.qrCode) {
      qrCodeBase64 = await QRCode.toDataURL(status.qrCode, { margin: 1, scale: 6 });
    }

    return NextResponse.json({
      connected: status.connected,
      phoneNumber: status.phoneNumber,
      qrCode: qrCodeBase64,
    });
  } catch (error) {
    console.error("Error fetching WA status:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
