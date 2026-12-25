import { gcm } from "@noble/ciphers/aes.js";
import { scryptAsync } from "@noble/hashes/scrypt.js";

import { parseSnapshot, SnapshotFormatError } from "./SnapshotValidation.ts";
import type { AppSnapshot } from "./StoreTypes.ts";

/**
 * `.enc` backup container, identical on iOS and Android:
 *   "TTV1" (4 bytes) | scrypt salt (16) | AES-GCM nonce (12) | ciphertext + 16-byte tag
 * Key = scrypt(passphrase, salt, N=2^15, r=8, p=1, 32 bytes). Plaintext is UTF-8 JSON.
 * The same blob is what CloudKit / Drive appDataFolder store.
 */
const MAGIC = new Uint8Array([0x54, 0x54, 0x56, 0x31]);
const SALT_LENGTH = 16;
const NONCE_LENGTH = 12;
const HEADER_LENGTH = MAGIC.length + SALT_LENGTH + NONCE_LENGTH;
const SCRYPT_PARAMS = { N: 2 ** 15, r: 8, p: 1, dkLen: 32 } as const;

export const MIN_PASSPHRASE_LENGTH = 8;
export const BACKUP_FORMAT_VERSION = 1;

export class BackupDecryptError extends Error {
  constructor() {
    super("Wrong passphrase or damaged backup file");
    this.name = "BackupDecryptError";
  }
}

export type RandomBytes = (length: number) => Uint8Array;

function deriveKey(passphrase: string, salt: Uint8Array): Promise<Uint8Array> {
  return scryptAsync(new TextEncoder().encode(passphrase.normalize("NFKC")), salt, SCRYPT_PARAMS);
}

export async function encodeBackup(
  snapshot: AppSnapshot,
  passphrase: string,
  randomBytes: RandomBytes,
  exportedAtMs: number,
): Promise<Uint8Array> {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters`);
  }
  const salt = randomBytes(SALT_LENGTH);
  const nonce = randomBytes(NONCE_LENGTH);
  const key = await deriveKey(passphrase, salt);
  const plaintext = new TextEncoder().encode(
    JSON.stringify({ formatVersion: BACKUP_FORMAT_VERSION, exportedAtMs, snapshot }),
  );
  const sealed = gcm(key, nonce, MAGIC).encrypt(plaintext);

  const out = new Uint8Array(HEADER_LENGTH + sealed.length);
  out.set(MAGIC, 0);
  out.set(salt, MAGIC.length);
  out.set(nonce, MAGIC.length + SALT_LENGTH);
  out.set(sealed, HEADER_LENGTH);
  return out;
}

export async function decodeBackup(
  blob: Uint8Array,
  passphrase: string,
): Promise<{ readonly exportedAtMs: number; readonly snapshot: AppSnapshot }> {
  if (blob.length <= HEADER_LENGTH || !MAGIC.every((b, i) => blob[i] === b)) {
    throw new BackupDecryptError();
  }
  const salt = blob.subarray(MAGIC.length, MAGIC.length + SALT_LENGTH);
  const nonce = blob.subarray(MAGIC.length + SALT_LENGTH, HEADER_LENGTH);
  const key = await deriveKey(passphrase, salt);

  let plaintext: Uint8Array;
  try {
    plaintext = gcm(key, nonce, MAGIC).decrypt(blob.subarray(HEADER_LENGTH));
  } catch {
    throw new BackupDecryptError();
  }

  const parsed: unknown = JSON.parse(new TextDecoder().decode(plaintext));
  if (typeof parsed !== "object" || parsed === null) throw new SnapshotFormatError("root");
  const root = parsed as Record<string, unknown>;
  if (root.formatVersion !== BACKUP_FORMAT_VERSION) throw new SnapshotFormatError("formatVersion");
  if (typeof root.exportedAtMs !== "number") throw new SnapshotFormatError("exportedAtMs");
  return { exportedAtMs: root.exportedAtMs, snapshot: parseSnapshot(root.snapshot) };
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Base64 without relying on Buffer/atob, which Hermes does not guarantee. */
export function bytesToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? B64[((b & 15) << 2) | (c >> 6)] : "=";
    out += i + 2 < bytes.length ? B64[c & 63] : "=";
  }
  return out;
}

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[^A-Za-z0-9+/]/g, "");
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n =
      (B64.indexOf(clean[i] ?? "A") << 18) |
      (B64.indexOf(clean[i + 1] ?? "A") << 12) |
      (B64.indexOf(clean[i + 2] ?? "A") << 6) |
      B64.indexOf(clean[i + 3] ?? "A");
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}
