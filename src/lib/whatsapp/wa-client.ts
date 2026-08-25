import { makeWASocket, DisconnectReason, Browsers } from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";
import { getPostgresAuthState } from "./pg-auth-state";
import { handleIncomingMessage } from "./message-handler";

const WAState = (globalThis as any).WAState || {
  sock: null,
  currentQrCode: null,
  isConnected: false,
  userPhoneNumber: null
};

if (process.env.NODE_ENV !== "production") {
  (globalThis as any).WAState = WAState;
}

// The singleton initializer
export async function initWhatsApp() {
  if (WAState.sock) {
    console.log("[WA] Socket already initialized.");
    return;
  }

  console.log("[WA] Initializing WhatsApp Client...");
  
  const { state, saveCreds } = await getPostgresAuthState();

  WAState.sock = makeWASocket({
    auth: state,
    printQRInTerminal: false, // We render it in the dashboard
    browser: Browsers.macOS("Desktop"),
    syncFullHistory: false,
    logger: pino({ level: "silent" }) as any,
  });

  WAState.sock.ev.on("creds.update", saveCreds);

  WAState.sock.ev.on("connection.update", (update: any) => {
    const { connection, lastDisconnect, qr } = update;
    
    if (qr) {
      WAState.currentQrCode = qr;
      WAState.isConnected = false;
      console.log("[WA] New QR Code generated.");
    }

    if (connection === "close") {
      WAState.isConnected = false;
      const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log("[WA] Connection closed due to ", lastDisconnect?.error, ", reconnecting ", shouldReconnect);
      
      // Destroy old socket
      WAState.sock = null;
      WAState.currentQrCode = null;
      
      if (shouldReconnect) {
        initWhatsApp();
      } else {
        console.log("[WA] Logged out. Needs new QR scan.");
      }
    } else if (connection === "open") {
      WAState.isConnected = true;
      WAState.currentQrCode = null;
      WAState.userPhoneNumber = WAState.sock?.user?.id?.split(":")[0] || null;
      console.log("[WA] Connected successfully as", WAState.userPhoneNumber);
    }
  });

  WAState.sock.ev.on("messages.upsert", async (m: any) => {
    if (m.type !== "notify") return;
    for (const msg of m.messages) {
      if (!msg.message || msg.key.fromMe) continue;
      
      const remoteJid = msg.key.remoteJid;
      if (!remoteJid || remoteJid.includes("@g.us")) continue; // Ignore groups for now
      
      const phoneNumber = remoteJid.split("@")[0];
      const text = msg.message.conversation || msg.message.extendedTextMessage?.text;
      
      if (text) {
        console.log(`[WA] Received from ${phoneNumber}: ${text}`);
        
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
}

export function getConnectionStatus() {
  return {
    connected: WAState.isConnected,
    qrCode: WAState.currentQrCode,
    phoneNumber: WAState.userPhoneNumber
  };
}

export async function requestRestart() {
  console.log("[WA] Dashboard requested restart.");
  if (WAState.sock) {
    WAState.sock.end(undefined);
    WAState.sock = null;
  }
  await initWhatsApp();
}

export async function requestLogout() {
  console.log("[WA] Dashboard requested logout.");
  if (WAState.sock) {
    await WAState.sock.logout();
    WAState.sock = null;
    WAState.isConnected = false;
    WAState.currentQrCode = null;
    WAState.userPhoneNumber = null;
  }
}
