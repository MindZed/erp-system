import { makeWASocket, DisconnectReason, Browsers, initAuthCreds, BufferJSON } from "@whiskeysockets/baileys";
import { PrismaClient } from "@prisma/client";
import pino from "pino";

const prisma = new PrismaClient();

async function getPostgresAuthState() {
  const writeData = async (data, id) => {
    const serialized = JSON.stringify(data, BufferJSON.replacer);
    await prisma.whatsAppAuthState.upsert({
      where: { id },
      update: { data: serialized },
      create: { id, data: serialized },
    });
  };

  const readData = async (id) => {
    const record = await prisma.whatsAppAuthState.findUnique({ where: { id } });
    if (record?.data) {
      return JSON.parse(record.data, BufferJSON.reviver);
    }
    return null;
  };

  const removeData = async (id) => {
    await prisma.whatsAppAuthState.deleteMany({ where: { id } });
  };

  let creds = await readData("creds");
  if (!creds) {
    creds = initAuthCreds();
    await writeData(creds, "creds");
  }

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data = {};
          await Promise.all(
            ids.map(async (id) => {
              try {
                const val = await readData(`${type}-${id}`);
                if (val) data[id] = val;
              } catch {}
            })
          );
          return data;
        },
        set: async (data) => {
          const tasks = [];
          for (const category in data) {
            for (const id in data[category]) {
              const val = data[category][id];
              const dbId = `${category}-${id}`;
              if (val) tasks.push(writeData(val, dbId));
              else tasks.push(removeData(dbId));
            }
          }
          await Promise.all(tasks);
        },
      },
    },
    saveCreds: () => writeData(creds, "creds"),
  };
}

export async function sendWhatsAppNotification(messageText, recipientNumber = "919830509865") {
  console.log(`[Notify] Connecting to WhatsApp to send update to ${recipientNumber}...`);
  const { state, saveCreds } = await getPostgresAuthState();

  return new Promise((resolve, reject) => {
    let attempt = 0;
    const maxAttempts = 3;

    function connect() {
      attempt++;
      console.log(`[Notify] Connection attempt ${attempt}/${maxAttempts}...`);

      const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false,
        browser: Browsers.macOS("Desktop"),
        syncFullHistory: false,
        logger: pino({ level: "silent" }),
        connectTimeoutMs: 30000,
        keepAliveIntervalMs: 15000,
      });

      sock.ev.on("creds.update", saveCreds);

      let isDone = false;

      sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        console.log(`[Notify] Connection update (attempt ${attempt}):`, {
          connection,
          error: lastDisconnect?.error?.message,
          statusCode,
          qr: !!qr,
        });

        if (qr) {
          console.log("[Notify] WhatsApp session requires QR scan! Session not currently logged in.");
          isDone = true;
          sock.end(undefined);
          resolve({ success: false, reason: "NEEDS_QR_SCAN" });
          return;
        }

        if (connection === "open" && !isDone) {
          console.log("[Notify] Connection open! Sending message immediately...");
          try {
            const jid = `${recipientNumber.replace(/[^0-9]/g, "")}@s.whatsapp.net`;
            await sock.sendMessage(jid, { text: `🤖 [MindZed ERP Agent Update]\n\n${messageText}` });
            console.log(`[Notify] ✅ Notification successfully delivered to ${jid}!`);
            isDone = true;
            setTimeout(() => {
              sock.end(undefined);
              resolve({ success: true });
            }, 1000);
          } catch (err) {
            console.warn("[Notify] Failed to send on open:", err?.message || err);
          }
        }

        if (connection === "close" && !isDone) {
          if (statusCode === 440 || statusCode === 428) {
            console.log(`[Notify] Socket closed with ${statusCode}. Waiting 5s before attempt ${attempt + 1}...`);
            sock.end(undefined);
            if (attempt < maxAttempts) {
              setTimeout(connect, 5000);
            } else {
              resolve({ success: false, reason: `CONFLICT_${statusCode}` });
            }
          } else {
            sock.end(undefined);
            resolve({ success: false, reason: `CLOSED_${statusCode}` });
          }
        }
      });
    }

    connect();
  });
}

// Allow direct CLI invocation: node --env-file=.env.local scripts/notify-user.mjs "Your message here"
if (process.argv[2]) {
  sendWhatsAppNotification(process.argv[2])
    .then((res) => {
      console.log("[Notify Result]", res);
      process.exit(0);
    })
    .catch((err) => {
      console.error("[Notify Error]", err);
      process.exit(1);
    });
}
