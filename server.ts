import { createServer } from "http";
import { parse } from "url";
import next from "next";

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
