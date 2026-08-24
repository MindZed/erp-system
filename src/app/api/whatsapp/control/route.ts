import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { action } = await req.json();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requestRestart, requestLogout, initWhatsApp } = require("@/lib/whatsapp/wa-client");

    if (action === "restart") {
      await requestRestart();
      return NextResponse.json({ success: true });
    } else if (action === "logout") {
      await requestLogout();
      return NextResponse.json({ success: true });
    } else if (action === "start") {
      await initWhatsApp();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in WA control:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
