import crypto from "crypto";

const PREFIX = "enc:v1:";

function getEncryptionKey(): Buffer {
  const secret =
    process.env.ENCRYPTION_SECRET ||
    process.env.AUTH_SECRET ||
    "mindzed-local-fallback-encryption-key-change-in-prod";
  return crypto.createHash("sha256").update(secret).digest();
}

/**
 * Encrypts a sensitive secret using AES-256-GCM before persisting to PostgreSQL.
 */
export function encryptSecret(plaintext: string): string {
  if (!plaintext) return plaintext;
  if (plaintext.startsWith(PREFIX)) return plaintext;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts a stored secret. Gracefully returns legacy plaintext values if not prefixed.
 */
export function decryptSecret(stored: string | null | undefined): string {
  if (!stored) return "";
  if (!stored.startsWith(PREFIX)) return stored;

  try {
    const parts = stored.slice(PREFIX.length).split(":");
    if (parts.length !== 3) return "";
    const [ivHex, authTagHex, cipherHex] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const encrypted = Buffer.from(cipherHex, "hex");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch (err) {
    console.error("[CRYPTO] Failed to decrypt secret:", err);
    return "";
  }
}

/**
 * Returns a masked preview (e.g. sk-••••1234) without exposing the full key to client views.
 */
export function maskSecret(stored: string | null | undefined): string {
  const plain = decryptSecret(stored);
  if (!plain) return "";
  if (plain.length <= 8) return "••••••••";
  return `${plain.slice(0, 4)}••••${plain.slice(-4)}`;
}

/**
 * Computes a deterministic SHA-256 hex digest (used for OTP hashing and signatures).
 */
export function sha256Digest(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}
