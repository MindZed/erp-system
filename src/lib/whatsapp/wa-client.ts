import { makeWASocket, DisconnectReason, Browsers } from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";
import { getPostgresAuthState } from "./pg-auth-state";
import { handleIncomingMessage } from "./message-handler";

const WAState = (globalThis as any).WAState || {
  sock: null,
  currentQrCode: null,
  isConnected: false,
  userPhoneNumber: null,
  isInitializing: false,
  reconnectAttempts: 0,
  lastConnectedAt: null as string | null,
};

(globalThis as any).WAState = WAState;

// The singleton initializer
export async function initWhatsApp() {
  if (WAState.sock || WAState.isInitializing) {
    console.log("[WA] Socket already initialized or initializing.");
    return;
  }

  WAState.isInitializing = true;
  console.log("[WA] Initializing WhatsApp Client...");
  
  try {
    const { state, saveCreds } = await getPostgresAuthState();

    const sock = makeWASocket({
      auth: state,
      printQRInTerminal: false, // We render it in the dashboard
      browser: Browsers.macOS("Desktop"),
      syncFullHistory: false,
      logger: pino({ level: "silent" }) as any,
    });

    WAState.sock = sock;

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update: any) => {
      const { connection, lastDisconnect, qr } = update;
      
      if (qr) {
        WAState.currentQrCode = qr;
        WAState.isConnected = false;
        console.log("[WA] New QR Code generated.");
      }

      if (connection === "close") {
        WAState.isConnected = false;
        const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        console.log("[WA] Connection closed due to", lastDisconnect?.error, ", statusCode:", statusCode, ", reconnecting:", shouldReconnect);
        
        WAState.sock = null;
        WAState.currentQrCode = null;
        
        if (shouldReconnect && (WAState.reconnectAttempts || 0) < 10) {
          WAState.reconnectAttempts = (WAState.reconnectAttempts || 0) + 1;
          const backoffMs = Math.min(3000 * Math.pow(2, WAState.reconnectAttempts - 1), 60000);
          console.log(`[WA] Scheduling reconnect attempt #${WAState.reconnectAttempts} in ${backoffMs}ms...`);
          setTimeout(() => {
            initWhatsApp().catch((err) => {
              console.error("[WA] Error during automatic reconnect:", err);
            });
          }, backoffMs);
        } else {
          console.log("[WA] Logged out or max retries reached. Needs manual restart / QR scan.");
        }
      } else if (connection === "open") {
        WAState.isConnected = true;
        WAState.currentQrCode = null;
        WAState.reconnectAttempts = 0;
        WAState.lastConnectedAt = new Date().toISOString();
        WAState.userPhoneNumber = sock?.user?.id?.split(":")[0] || null;
        console.log("[WA] Connected successfully as", WAState.userPhoneNumber);
      }
    });

  WAState.sock.ev.on("messages.upsert", async (m: any) => {
    if (m.type !== "notify") return;
    for (const msg of m.messages) {
      if (!msg.message || msg.key.fromMe) continue;
      
      const remoteJid = msg.key.remoteJid;
      if (!remoteJid || remoteJid.includes("@g.us")) continue; // Ignore groups for now
      
      const text = msg.message.conversation || msg.message.extendedTextMessage?.text;
      
      if (text) {
        console.log(`[WA] Received from ${remoteJid}: ${text}`);

        // 1. Try routing to CRM Lead first (resolves @lid to real Lead)
        try {
          const { routeIncomingMessageToLead } = await import("./lead-chat-router");
          const handledAsLead = await routeIncomingMessageToLead(WAState.sock, msg, text);
          if (handledAsLead) {
            console.log(`[WA] Message from ${remoteJid} successfully processed by CRM Lead router.`);
            continue;
          }
        } catch (leadRouteErr) {
          console.error("[WA] Error in Lead router:", leadRouteErr);
        }

        // 2. Fallback to existing AI Demo handler
        const phoneNumber = remoteJid.split("@")[0];
        await handleIncomingMessage(
          phoneNumber, 
          remoteJid, 
          text, 
          async (to, replyText) => {
            if (WAState.sock) {
              await WAState.sock.sendMessage(remoteJid, { text: replyText });
            }
          },
          async () => {
            if (WAState.sock) {
              await WAState.sock.sendPresenceUpdate("composing", remoteJid);
            }
          }
        );
      }
    }
  });
  } catch (err) {
    console.error("[WA] Initialization error:", err);
    WAState.sock = null;
    throw err;
  } finally {
    WAState.isInitializing = false;
  }
}

export function getWhatsAppSocket() {
  return WAState.sock;
}

export function getConnectionStatus() {
  return {
    connected: WAState.isConnected,
    qrCode: WAState.currentQrCode,
    phoneNumber: WAState.userPhoneNumber,
    reconnectAttempts: WAState.reconnectAttempts ?? 0,
    lastConnectedAt: WAState.lastConnectedAt ?? null,
  };
}

export async function requestRestart() {
  console.log("[WA] Dashboard requested restart.");
  if (WAState.sock) {
    try {
      WAState.sock.end(undefined);
    } catch (e) {
      console.error("[WA] Error closing socket on restart:", e);
    }
    WAState.sock = null;
  }
  WAState.isConnected = false;
  WAState.currentQrCode = null;
  await new Promise((resolve) => setTimeout(resolve, 1000));
  await initWhatsApp();
}

export async function requestLogout() {
  console.log("[WA] Dashboard requested logout.");
  if (WAState.sock) {
    try {
      await WAState.sock.logout();
    } catch (e) {
      console.error("[WA] Error during logout:", e);
    }
    WAState.sock = null;
    WAState.isConnected = false;
    WAState.currentQrCode = null;
    WAState.userPhoneNumber = null;
  }
}
