import {renewals} from "./src/lib/billing/renewals";
import { createServer } from "http";
import { parse } from "url";
import next from "next";
import prisma from "./src/lib/prisma";
import { dailyBriefing } from "./src/lib/planner/briefing";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);
// when using middleware `hostname` and `port` must be provided below
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(async () => {
  createServer(async (req, res) => {
    try {
      if (!req.url) return;
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  })
    .once("error", (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
      if (!dev && process.env.PROJECT_REMINDERS !== "off") {
        let completed = "";
        const tick = async () => {
          const now = new Date();
          const local = new Date(now.getTime() + 330 * 60000).toISOString();
          const day = local.slice(0, 10);
          if (local.slice(11, 16) < "09:00" || completed === day) return;
          try {
            const rows = await dailyBriefing(prisma, now);
            completed = day;
            console.log("Daily project notifications created", rows.length);
          } catch {
            console.error("Project briefing failed, retrying in one minute");
          }
        };
        void tick();
        setInterval(tick, 60000).unref();
      }

      if(!dev && process.env.HOSTING_REMINDERS!=="off"){
        let last="",running=false;
        const check=async()=>{
          const local=new Date(Date.now()+19800000).toISOString();
          const day=local.slice(0,10);
          if(running||last===day||local.slice(11,16)<"09:00")return;
          running=true;
          try{await renewals(prisma);last=day}
          catch{console.error("Hosting reminders incomplete. Retrying in five minutes.")}
          finally{running=false}
        };
        void check();
        setInterval(check,300000).unref();
      }

      // Auto-start WhatsApp once the HTTP server is up and listening.
      // In dev, Next.js hot reloads frequently which can cause Baileys conflicts,
      // so it can be triggered manually via dashboard or via AUTO_START_WHATSAPP=true.
      if (!dev || process.env.AUTO_START_WHATSAPP === "true") {
        const startWhatsAppWithRetry = async (retries = 5, delayMs = 3000) => {
          try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const { initWhatsApp } = require("./src/lib/whatsapp/wa-client");
            await initWhatsApp();
            console.log("[WA] Auto-started WhatsApp successfully on server launch");
          } catch (e) {
            console.error(`[WA] Failed to initialize WhatsApp on startup (${retries} retries left):`, e);
            if (retries > 0) {
              setTimeout(() => startWhatsAppWithRetry(retries - 1, Math.min(delayMs * 1.5, 15000)), delayMs);
            }
          }
        };
        // Small initial delay to ensure database connection pool is established
        setTimeout(() => startWhatsAppWithRetry(), 1000);
      }
    });
});
