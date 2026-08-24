// src/lib/generate-api-key.ts
import crypto from "crypto";

export function generateClientApiKey(): string {
  // Generates something like: mz-sk-1b9d6bcdb624a02c...
  const randomBytes = crypto.randomBytes(32).toString("hex");
  return `mz-sk-${randomBytes}`;
}

export function hashApiKey(apiKey: string): string {
  // SHA-256 hash for secure storage
  return crypto.createHash("sha256").update(apiKey).digest("hex");
}
