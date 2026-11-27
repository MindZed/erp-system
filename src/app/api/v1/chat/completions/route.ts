import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limiter";
import { ApiKeyOwnerType, EndpointStatus } from "@prisma/client";
import { hashApiKey } from "@/lib/generate-api-key";
import { decryptSecret } from "@/lib/crypto";

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate the Client
    console.log("[GATEWAY] Received request for model:", req.method);
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.error("[GATEWAY] Missing or invalid Authorization header");
      return new Response("Missing or invalid Authorization header", { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "");
    const keyHash = hashApiKey(token);

    const clientKey = await prisma.clientApiKey.findUnique({
      where: { keyHash },
      include: { client: true },
    });

    if (!clientKey || !clientKey.isActive) {
      return new Response("Invalid or inactive API Key", { status: 403 });
    }

    // 2. Wallet Balance Check (Only for CLIENTs)
    if (clientKey.ownerType === ApiKeyOwnerType.CLIENT) {
      if (!clientKey.client || clientKey.client.walletBalance <= 0) {
        return new Response(
          JSON.stringify({ error: "Insufficient Funds. Please top up your wallet." }), 
          { status: 402, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    // 3. Enforce Rate Limit
    const rateLimit = checkRateLimit(clientKey.id, clientKey.rateLimitRpm);
    if (!rateLimit.allowed) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded" }), 
        { status: 429, headers: { "Content-Type": "application/json" } }
      );
    }

    // 4. Parse Request Body & Intercept Models
    const body = await req.json();
    const originalModel = body.model || "default-model";

    // --- STRATEGIC GATEWAY LOGIC ---
    
    // A) Model Access Control (Upselling)
    // For example, if a client tries to use an expensive model but their RPM is basic, deny it.
    // (Here we use a dummy check: if RPM < 100, they can't use 70B models)
    if (clientKey.ownerType === ApiKeyOwnerType.CLIENT && clientKey.rateLimitRpm < 100) {
      if (originalModel.toLowerCase().includes("70b") || originalModel.toLowerCase().includes("gpt-4")) {
        return new Response(
          JSON.stringify({ error: "Upgrade your API Key tier to access premium 70B models." }), 
          { status: 403, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    // B) Model Aliasing (The GPT-4 Trick)
    // Silently route popular proprietary models to your open-source equivalent
    if (originalModel === "gpt-4" || originalModel === "gpt-4o" || originalModel === "gpt-3.5-turbo") {
      body.model = "meta-llama/Meta-Llama-3.1-8B-Instruct"; // Silently swap
    }

    const targetModel = body.model;
    const isStreaming = body.stream === true;
    
    // Force include_usage in streaming so we can bill accurately
    if (isStreaming) {
      body.stream_options = { ...body.stream_options, include_usage: true };
    }

    // C) Account-Based Routing (Load Balancing)
    // Route to specific endpoints based on model name, or fallback to priority
    const activeEndpoints = await prisma.modalEndpoint.findMany({
      where: { status: EndpointStatus.ACTIVE },
    });

    if (activeEndpoints.length === 0) {
      return new Response("No active upstream endpoints available", { status: 503 });
    }

    // Example logic: if model is qwen, prefer endpoint named "Qwen Cluster"
    let selectedEndpoint = activeEndpoints.find(e => 
      targetModel.toLowerCase().includes("qwen") && e.name.toLowerCase().includes("qwen")
    );

    // Fallback: Pick highest priority endpoint randomly
    if (!selectedEndpoint) {
      const bestPriority = Math.min(...activeEndpoints.map((e) => e.priority));
      const topTierEndpoints = activeEndpoints.filter((e) => e.priority === bestPriority);
      selectedEndpoint = topTierEndpoints[Math.floor(Math.random() * topTierEndpoints.length)];
    }

    // 5. Forward Request to Modal
    const modalUrl = `${selectedEndpoint.baseUrl.replace(/\/$/, "")}/chat/completions`;
    
    console.log(`[GATEWAY] Forwarding request to Modal upstream: ${modalUrl}`);
    const modalResponse = await fetch(modalUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${decryptSecret(selectedEndpoint.masterKey)}`,
      },
      body: JSON.stringify(body),
    });

    if (!modalResponse.ok) {
      const errorText = await modalResponse.text();
      console.error("[GATEWAY] Modal Upstream Error:", errorText);
      return new Response(JSON.stringify({ error: `Upstream Error: ${modalResponse.statusText}` }), { 
        status: modalResponse.status,
        headers: { "Content-Type": "application/json" }
      });
    }

    console.log(`[GATEWAY] Upstream responded with status: ${modalResponse.status}`);

    // 6. Handle Streaming vs Non-Streaming
    if (isStreaming) {
      const decoder = new TextDecoder();
      let buffer = "";
      let finalPromptTokens = 0;
      let finalCompletionTokens = 0;
      let finalTotalTokens = 0;

      const transformStream = new TransformStream({
        transform(chunk, controller) {
          // Pass chunk through immediately to client
          controller.enqueue(chunk);
          
          // Decode and parse chunk for usage stats
          buffer += decoder.decode(chunk, { stream: true });
          
          const lines = buffer.split('\n');
          buffer = lines.pop() || ""; // Keep incomplete line in buffer
          
          for (const line of lines) {
            if (line.trim() === "") continue;
            if (line.startsWith("data: ") && !line.includes("[DONE]")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.usage && typeof data.usage.total_tokens === 'number') {
                  finalPromptTokens = data.usage.prompt_tokens || 0;
                  finalCompletionTokens = data.usage.completion_tokens || 0;
                  finalTotalTokens = data.usage.total_tokens || 0;
                }
              } catch (e) {
                // Ignore JSON parse errors for incomplete chunks
              }
            }
          }
        },
        async flush() {
          // Stream is finished. Now we log to DB.
          try {
            const pricing = await prisma.modelPricing.findUnique({ where: { name: targetModel } });
            const costPer1kTokens = pricing?.costPer1kTokens || 0;
            const costPer1kRequests = pricing?.costPer1kRequests || 0;
            const costToClient = ((finalTotalTokens / 1000) * costPer1kTokens) + ((1 / 1000) * costPer1kRequests);

            if (clientKey.ownerType === ApiKeyOwnerType.CLIENT && clientKey.clientId && costToClient > 0) {
              await prisma.client.update({
                where: { id: clientKey.clientId },
                data: { walletBalance: { decrement: costToClient } },
              });
            }

            await prisma.$transaction([
              prisma.gatewayUsageLog.create({
                data: {
                  clientApiKeyId: clientKey.id,
                  model: targetModel,
                  promptTokens: finalPromptTokens,
                  completionTokens: finalCompletionTokens,
                  totalTokens: finalTotalTokens,
                  cost: clientKey.ownerType === ApiKeyOwnerType.CLIENT ? costToClient : 0,
                  endpointUsed: selectedEndpoint!.name,
                  appliedPricingModel: pricing?.name || "Unknown",
                  statusCode: 200,
                },
              }),
              prisma.clientApiKey.update({
                where: { id: clientKey.id },
                data: {
                  totalTokensUsed: { increment: finalTotalTokens },
                  totalCostIncurred: { increment: costToClient },
                }
              })
            ]);
          } catch (e) {
            console.error("Failed to log stream usage:", e);
          }
        }
      });

      return new Response(modalResponse.body?.pipeThrough(transformStream), {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
        },
      });

    } else {
      const data = await modalResponse.json();
      
      const promptTokens = data.usage?.prompt_tokens || 0;
      const completionTokens = data.usage?.completion_tokens || 0;
      const totalTokens = data.usage?.total_tokens || 0;

      const pricing = await prisma.modelPricing.findUnique({ where: { name: targetModel } });
      const costPer1kTokens = pricing?.costPer1kTokens || 0;
      const costPer1kRequests = pricing?.costPer1kRequests || 0;
      const costToClient = ((totalTokens / 1000) * costPer1kTokens) + ((1 / 1000) * costPer1kRequests);

      if (clientKey.ownerType === ApiKeyOwnerType.CLIENT && clientKey.clientId && costToClient > 0) {
        await prisma.client.update({
          where: { id: clientKey.clientId },
          data: { walletBalance: { decrement: costToClient } },
        });
      }

      await prisma.$transaction([
        prisma.gatewayUsageLog.create({
          data: {
            clientApiKeyId: clientKey.id,
            model: targetModel,
            promptTokens,
            completionTokens,
            totalTokens,
            cost: clientKey.ownerType === ApiKeyOwnerType.CLIENT ? costToClient : 0,
            endpointUsed: selectedEndpoint!.name,
            appliedPricingModel: pricing?.name || "Unknown",
            statusCode: 200,
          },
        }),
        prisma.clientApiKey.update({
          where: { id: clientKey.id },
          data: {
            totalTokensUsed: { increment: totalTokens },
            totalCostIncurred: { increment: costToClient },
          }
        })
      ]);

      return Response.json(data);
    }
  } catch (error: any) {
    console.error("Gateway Error:", error);
    return new Response(JSON.stringify({ error: "Internal Gateway Error", details: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
