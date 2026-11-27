import prisma from "../prisma";
import { WAPinManager } from "./pin-manager";
import { decryptSecret } from "../crypto";

// Map to track who we've already greeted this session
const greetedNumbers = new Set<string>();

const userChats = ((globalThis as any).userChats || new Map<string, { role: string, content: string }[]>()) as Map<string, { role: string, content: string }[]>;
if (process.env.NODE_ENV !== "production") {
  (globalThis as any).userChats = userChats;
}

export async function handleIncomingMessage(
  phoneNumber: string, 
  remoteJid: string, 
  incomingText: string, 
  sendMessage: (to: string, text: string) => Promise<void>,
  sendPresence?: () => Promise<void>
) {
  try {
    const textToMatch = incomingText.trim();
    
    // 1a. Awaiting Name Check
    if (WAPinManager.isAwaitingName(remoteJid)) {
      await prisma.whatsAppWhitelist.updateMany({
        where: { phoneNumber: remoteJid },
        data: { label: textToMatch }
      });
      WAPinManager.consumeAwaitingName(remoteJid);
      await sendMessage(phoneNumber, `✨ Thank you, ${textToMatch}! You are now ready to chat with the AI.`);
      return;
    }

    // 1b. PIN Interception Check
    if (textToMatch.startsWith("PIN-") && WAPinManager.isValidPin(textToMatch)) {
      WAPinManager.consumePin(textToMatch);
      // We save the full remoteJid to avoid suffix issues in the future
      await prisma.whatsAppWhitelist.create({
        data: { phoneNumber: remoteJid, label: "Pending Name" }
      });
      WAPinManager.setAwaitingName(remoteJid, "Pending Name");
      await sendMessage(phoneNumber, "✅ Device Linked Successfully!\n\nPlease reply with your name so we can identify you:");
      return;
    }

    // 1c. Check if number is whitelisted (using raw remoteJid, phoneNumber, or clean digits)
    const cleanPhone = phoneNumber.replace(/[^0-9]/g, "");
    const last10 = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone;
    const whitelist = await prisma.whatsAppWhitelist.findFirst({
      where: { 
        OR: [
          { phoneNumber },
          { phoneNumber: remoteJid },
          { phoneNumber: cleanPhone },
          { phoneNumber: `+${cleanPhone}` },
          ...(last10.length >= 8 ? [{ phoneNumber: { endsWith: last10 } }] : [])
        ]
      }
    });
    
    if (!whitelist) {
      console.log(`[WA-AI] Ignored message from ${phoneNumber} (${remoteJid}) - not whitelisted`);
      return;
    }

    // 2. Fetch the active Demo Type
    const activeDemo = await prisma.whatsAppDemoType.findFirst({
      where: { isActive: true }
    });

    if (!activeDemo) {
      console.log(`[WA-AI] No active demo type configured.`);
      return;
    }

    // 2b. Check for /reset command
    if (textToMatch === "/reset") {
      userChats.delete(phoneNumber);
      await sendMessage(phoneNumber, "🔄 Context has been reset. We can start a new conversation.");
      return;
    }

    // 2c. Send typing presence
    if (sendPresence) {
      await sendPresence();
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // 3. Send greeting if first time
    if (activeDemo.greetingMessage && !greetedNumbers.has(phoneNumber)) {
      await sendMessage(phoneNumber, activeDemo.greetingMessage);
      greetedNumbers.add(phoneNumber);
      // Optional delay so it looks natural
      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    // 4. Build System Prompt
    let fullSystemPrompt = activeDemo.systemPrompt;
    if (activeDemo.businessData) {
      fullSystemPrompt += `\n\nBusiness Data:\n${activeDemo.businessData}`;
    }
    if (activeDemo.faqPairs) {
      fullSystemPrompt += `\n\nFAQ:\n${activeDemo.faqPairs}`;
    }

    // Retrieve past context and append new message
    let chatHistory = userChats.get(phoneNumber) || [];
    chatHistory.push({ role: "user", content: incomingText });
    
    // Keep only last 8 messages
    if (chatHistory.length > 8) {
      chatHistory = chatHistory.slice(chatHistory.length - 8);
    }
    userChats.set(phoneNumber, chatHistory);

    const payloadMessages = [
      { role: "system", content: fullSystemPrompt },
      ...chatHistory
    ];

    // 5. Build payload for AI Gateway
    const payload = {
      model: activeDemo.modelName || "meta-llama/Meta-Llama-3.1-8B-Instruct",
      messages: payloadMessages,
      stream: false, // Don't stream to whatsapp
    };

    // 6. Call the internal AI Gateway
    // NOTE: Because this is running server-side on the same network/host,
    // we use a relative URL or direct function call. In a standalone server, we hit the absolute URL.
    // For simplicity, since the Custom Next.js server handles API routes, 
    // we can hit the absolute URL of the deployed app, but since we don't know it,
    // we use localhost with the port we are running on.
    const port = process.env.PORT || 3000;
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `http://127.0.0.1:${port}`;
    const apiUrl = `${baseUrl.replace(/\/$/, "")}/api/v1/chat/completions`;
    
    console.log(`[WA-AI] Generating reply using ${payload.model}... (Targeting: ${apiUrl})`);
    
    // We require the API Key to be set in the active demo.
    const rawKey = decryptSecret(activeDemo.apiKey);
    if (!rawKey) {
       console.error("[WA-AI] No API Key set in the active demo.");
       await sendMessage(phoneNumber, "Configuration error. Missing gateway API key for this demo.");
       return;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000); // 90s timeout for GPU cold starts
      
      console.log("[WA-AI] Firing fetch request...");
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${rawKey}`
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      console.log(`[WA-AI] Gateway responded with status: ${response.status}`);

    if (!response.ok) {
      console.error("[WA-AI] AI Gateway error:", await response.text());
      await sendMessage(phoneNumber, "I'm having trouble thinking right now. Please try again later.");
      return;
    }

    const data = await response.json();
    console.log("[WA-AI] Raw AI Gateway Response:", JSON.stringify(data).substring(0, 500));
    const replyText = data.choices?.[0]?.message?.content;

    if (replyText) {
      // Add assistant reply to history
      chatHistory.push({ role: "assistant", content: replyText });
      userChats.set(phoneNumber, chatHistory);

      console.log(`[WA-AI] Sending WhatsApp reply to ${phoneNumber}...`);
      await sendMessage(phoneNumber, replyText);
      console.log("[WA-AI] WhatsApp message successfully dispatched.");
    } else {
      console.error("[WA-AI] AI Gateway did not return 'choices[0].message.content'. Full payload:", JSON.stringify(data));
    }

    } catch (innerError) {
      console.error("[WA-AI] Inner fetch error:", innerError);
    }
  } catch (error) {
    console.error("[WA-AI] Error handling message:", error);
  }
}
