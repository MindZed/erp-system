import { makeWASocket, DisconnectReason, Browsers } from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";
import { getPostgresAuthState } from "./pg-auth-state";
import { handleIncomingMessage } from "./message-handler";

let sock: ReturnType<typeof makeWASocket> | null = null;
let currentQrCode: string | null = null;
let isConnected = false;
let userPhoneNumber: string | null = null;

// The singleton initializer
export async function initWhatsApp() {
  if (sock) {
    console.log("[WA] Socket already initialized.");
    return;
  }

  console.log("[WA] Initializing WhatsApp Client...");
  
  const { state, saveCreds } = await getPostgresAuthState();

  sock = makeWASocket({
    auth: state,
    printQRInTerminal: false, // We render it in the dashboard
    browser: Browsers.macOS("Desktop"),
    syncFullHistory: false,
    logger: pino({ level: "silent" }) as any,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect, qr } = update;
    
    if (qr) {
      currentQrCode = qr;
      isConnected = false;
      console.log("[WA] New QR Code generated.");
    }

    if (connection === "close") {
      isConnected = false;
      const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log("[WA] Connection closed due to ", lastDisconnect?.error, ", reconnecting ", shouldReconnect);
      
      // Destroy old socket
      sock = null;
      currentQrCode = null;
      
      if (shouldReconnect) {
        initWhatsApp();
      } else {
        console.log("[WA] Logged out. Needs new QR scan.");
      }
    } else if (connection === "open") {
      isConnected = true;
      currentQrCode = null;
      userPhoneNumber = sock?.user?.id?.split(":")[0] || null;
      console.log("[WA] Connected successfully as", userPhoneNumber);
    }
  });

  sock.ev.on("messages.upsert", async (m) => {
    if (m.type !== "notify") return;
    for (const msg of m.messages) {
      if (!msg.message || msg.key.fromMe) continue;
      
      const remoteJid = msg.key.remoteJid;
      if (!remoteJid || remoteJid.includes("@g.us")) continue; // Ignore groups for now
      
      const phoneNumber = remoteJid.split("@")[0];
      const text = msg.message.conversation || msg.message.extendedTextMessage?.text;
      
      if (text) {
        console.log(`[WA] Received from ${phoneNumber}: ${text}`);
        
        await handleIncomingMessage(phoneNumber, text, async (to, replyText) => {
          if (sock) {
            await sock.sendMessage(`${to}@s.whatsapp.net`, { text: replyText });
          }
        });
      }
    }
  });
}

export function getConnectionStatus() {
  return {
    connected: isConnected,
    qrCode: currentQrCode,
    phoneNumber: userPhoneNumber
  };
}

export async function requestRestart() {
  console.log("[WA] Dashboard requested restart.");
  if (sock) {
    sock.end(undefined);
    sock = null;
  }
  await initWhatsApp();
}

export async function requestLogout() {
  console.log("[WA] Dashboard requested logout.");
  if (sock) {
    await sock.logout();
    sock = null;
    isConnected = false;
    currentQrCode = null;
    userPhoneNumber = null;
  }
}
