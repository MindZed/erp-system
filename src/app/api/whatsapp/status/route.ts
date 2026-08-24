import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import QRCode from "qrcode";
import { getConnectionStatus } from "@/lib/whatsapp/wa-client";

export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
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
