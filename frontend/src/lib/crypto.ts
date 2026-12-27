/**
 * FileForge Cryptographic Vault (Browser Web Crypto API)
 * Format: FFENC1 (6 bytes) | salt (16 bytes) | iv (12 bytes) | metaLen (4 bytes BE) | metaJSON | ciphertext
 * Key derivation: PBKDF2-HMAC-SHA256 (250,000 iterations)
 * Cipher: AES-256-GCM (authenticated encryption — detects wrong passwords & tampering)
 */

const MAGIC = new TextEncoder().encode("FFENC1");
const SALT_LEN = 16;
const IV_LEN = 12;
const ITERATIONS = 250_000;

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptFileToFFEnc(file: File, password: string): Promise<{ blob: Blob; outputName: string }> {
  if (!password || password.length < 4) {
    throw new Error("Password must be at least 4 characters.");
  }

  const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LEN));
  const key = await deriveKey(password, salt);

  const plainBytes = await file.arrayBuffer();
  const meta = JSON.stringify({
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
    encryptedAt: new Date().toISOString(),
  });
  const metaBytes = new TextEncoder().encode(meta);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource, additionalData: metaBytes as BufferSource },
    key,
    plainBytes
  );

  const totalLen = MAGIC.length + SALT_LEN + IV_LEN + 4 + metaBytes.length + cipherBuffer.byteLength;
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  let offset = 0;

  out.set(MAGIC, offset); offset += MAGIC.length;
  out.set(salt, offset); offset += SALT_LEN;
  out.set(iv, offset); offset += IV_LEN;
  view.setUint32(offset, metaBytes.length, false); offset += 4;
  out.set(metaBytes, offset); offset += metaBytes.length;
  out.set(new Uint8Array(cipherBuffer), offset);

  return {
    blob: new Blob([out], { type: "application/octet-stream" }),
    outputName: `${file.name}.ffenc`,
  };
}

export async function decryptFFEncFile(file: File, password: string): Promise<{ blob: Blob; outputName: string; originalType: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const minHeader = MAGIC.length + SALT_LEN + IV_LEN + 4;
  if (bytes.length < minHeader) {
    throw new Error("Invalid .ffenc file (header too short).");
  }

  const magicText = new TextDecoder().decode(bytes.slice(0, MAGIC.length));
  if (magicText !== "FFENC1") {
    throw new Error("Unrecognized encrypted file format (expected FFENC1 .ffenc container).");
  }

  let offset = MAGIC.length;
  const salt = bytes.slice(offset, offset + SALT_LEN); offset += SALT_LEN;
  const iv = bytes.slice(offset, offset + IV_LEN); offset += IV_LEN;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const metaLen = view.getUint32(offset, false); offset += 4;

  if (offset + metaLen >= bytes.length) {
    throw new Error("Corrupted .ffenc metadata header.");
  }

  const metaBytes = bytes.slice(offset, offset + metaLen); offset += metaLen;
  const cipherBytes = bytes.slice(offset);

  const key = await deriveKey(password, salt);
  let plainBuffer: ArrayBuffer;
  try {
    plainBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource, additionalData: metaBytes as BufferSource },
      key,
      cipherBytes as BufferSource
    );
  } catch {
    throw new Error("Incorrect password or corrupted file.");
  }

  const meta = JSON.parse(new TextDecoder().decode(metaBytes)) as { name?: string; type?: string };
  const outputName = meta.name || file.name.replace(/\.ffenc$/i, "") || "decrypted_file";
  const originalType = meta.type || "application/octet-stream";

  return {
    blob: new Blob([plainBuffer], { type: originalType }),
    outputName,
    originalType,
  };
}

export async function sha256File(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function passwordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (score <= 1) return { score: 20, label: "Weak", color: "#ef4444" };
  if (score === 2) return { score: 45, label: "Fair", color: "#f59e0b" };
  if (score === 3 || score === 4) return { score: 75, label: "Strong", color: "#10b981" };
  return { score: 100, label: "Very Strong", color: "#06b6d4" };
}
