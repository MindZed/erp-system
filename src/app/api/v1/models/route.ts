import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { EndpointStatus } from "@prisma/client";
import { hashApiKey } from "@/lib/generate-api-key";
import { decryptSecret } from "@/lib/crypto";

export async function GET(req: NextRequest) {
  try {
    // 1. Authenticate the Client
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response("Missing or invalid Authorization header", { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "");
    const keyHash = hashApiKey(token);

    const clientKey = await prisma.clientApiKey.findUnique({
      where: { keyHash },
    });

    if (!clientKey || !clientKey.isActive) {
      return new Response("Invalid or inactive API Key", { status: 403 });
    }

    // 2. Find an active Modal endpoint to proxy the /models request
    const activeEndpoints = await prisma.modalEndpoint.findMany({
      where: { status: EndpointStatus.ACTIVE },
      orderBy: { priority: "asc" },
    });

    if (activeEndpoints.length === 0) {
      return new Response("No active upstream endpoints available", { status: 503 });
    }

    // Pick the highest priority endpoint
    const selectedEndpoint = activeEndpoints[0];
    
    // 3. Forward Request to Modal's /models endpoint
    const modalUrl = `${selectedEndpoint.baseUrl.replace(/\/$/, "")}/models`;
    
    const modalResponse = await fetch(modalUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${decryptSecret(selectedEndpoint.masterKey)}`,
      }
    });

    if (!modalResponse.ok) {
      const errorText = await modalResponse.text();
      console.error("Modal Upstream /models Error:", errorText);
      return new Response(JSON.stringify({ error: `Upstream Error: ${modalResponse.statusText}` }), { 
        status: modalResponse.status,
        headers: { "Content-Type": "application/json" }
      });
    }

    const data = await modalResponse.json();
    
    // Return the models list back to the client app (like Halucinatron)
    return Response.json(data);

  } catch (error: any) {
    console.error("Gateway /models Error:", error);
    return new Response(JSON.stringify({ error: "Internal Gateway Error", details: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
