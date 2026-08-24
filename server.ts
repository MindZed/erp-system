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
  // Only auto-start WhatsApp in production. 
  // In dev, Next.js restarts frequently which can cause Baileys to bug out if not careful,
  // so you can trigger it manually via the dashboard if needed in dev.
  if (!dev) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { initWhatsApp } = require("./src/lib/whatsapp/wa-client");
      await initWhatsApp();
    } catch (e) {
      console.error("Failed to initialize WhatsApp on startup", e);
    }
  }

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
    });
});
