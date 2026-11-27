#!/usr/bin/env node
// scripts/stitch.mjs — Direct helper to interact with Google Stitch MCP
import https from "node:https";

const API_KEY = process.env.STITCH_API_KEY || "AQ.Ab8RN6KPZOsQ98HdfxFpklGMhCbLX8qH4GBnK6-SvwTvctdniw";
const PROJECT_ID = process.env.STITCH_PROJECT_ID || "11721672102912449293";

async function mcpCall(method, params = {}) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method,
      params,
    });

    const req = https.request("https://stitch.googleapis.com/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": API_KEY,
        "Content-Length": Buffer.byteLength(postData),
      },
    }, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(body);
          if (parsed.error) return reject(new Error(parsed.error.message || JSON.stringify(parsed.error)));
          resolve(parsed.result);
        } catch (e) {
          reject(new Error(`Failed to parse response: ${body}`));
        }
      });
    });

    req.on("error", reject);
    req.write(postData);
    req.end();
  });
}

async function callTool(name, args = {}) {
  const result = await mcpCall("tools/call", { name, arguments: args });
  if (result.isError) {
    throw new Error(result.content?.[0]?.text || "Tool execution error");
  }
  const text = result.content?.[0]?.text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function downloadFile(url) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      method: "GET",
      headers: {
        "X-Goog-Api-Key": API_KEY,
      },
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadFile(res.headers.location).then(resolve).catch(reject);
      }
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
    });
    req.on("error", reject);
    req.end();
  });
}

const command = process.argv[2] || "list";

async function main() {
  if (command === "list") {
    const data = await callTool("list_screens", { projectId: PROJECT_ID });
    console.log(`Found ${data.screens?.length || 0} screens in project ${PROJECT_ID}:`);
    data.screens?.forEach((s, idx) => {
      const id = s.name.split("/").pop();
      console.log(`${idx + 1}. [${s.title}] (id: ${id})`);
    });
    return;
  }

  if (command === "get") {
    const target = process.argv[3];
    if (!target) {
      console.error("Usage: node scripts/stitch.mjs get <screenId | title>");
      process.exit(1);
    }

    const listData = await callTool("list_screens", { projectId: PROJECT_ID });
    const screen = listData.screens?.find(
      (s) => s.name.endsWith(target) || s.title.toLowerCase().includes(target.toLowerCase())
    );

    if (!screen) {
      console.error(`No screen matching "${target}" found.`);
      process.exit(1);
    }

    console.log(`Fetching details for: ${screen.title} (${screen.name})...`);
    const screenDetails = await callTool("get_screen", { name: screen.name });

    if (screenDetails.htmlCode?.downloadUrl) {
      const html = await downloadFile(screenDetails.htmlCode.downloadUrl);
      console.log(`\n--- HTML (${html.length} bytes) ---`);
      console.log(html.slice(0, 500) + "\n...[truncated]...");
      return html;
    } else {
      console.log("No HTML code available for this screen.");
    }
  }
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
