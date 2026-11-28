import crypto from "crypto";

const ALGO = "aes-256-gcm";

function getKey(): Buffer {
  const raw = process.env.CREDENTIALS_KEY;
  if (!raw) {
    throw new Error(
      "CREDENTIALS_KEY is not configured. Set a 32-byte base64 key in your environment."
    );
  }
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) {
    throw new Error("CREDENTIALS_KEY must decode to exactly 32 bytes (base64).");
  }
  return buf;
}

/** Encrypt a plaintext secret. Output format: v1.<iv b64>.<tag b64>.<ct b64> */
export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, getKey(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64"), tag.toString("base64"), ct.toString("base64")].join(".");
}

/** Decrypt a secret produced by encryptSecret. */
export function decryptSecret(enc: string): string {
  const parts = enc.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Unrecognized ciphertext format.");
  }
  const [, ivB64, tagB64, ctB64] = parts;
  const decipher = crypto.createDecipheriv(ALGO, getKey(), Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(ctB64, "base64")), decipher.final()]).toString("utf8");
}

/** True when the value looks like something encrypted by encryptSecret. */
export function looksEncrypted(v: string | null | undefined): boolean {
  return !!v && v.startsWith("v1.") && v.split(".").length === 4;
}
