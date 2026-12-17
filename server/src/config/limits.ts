/**
 * The one place the file size limit lives.
 *
 * The browser encrypts and holds a whole file in memory (there is no streaming), so the limit is
 * what a browser can honestly carry, chosen from measurements (see the Decisions in
 * `_PROJECT_JOURNAL.md`). It is deliberately not an environment setting: a bigger number in a
 * config file would only promise what the browser cannot do. The client reads it from
 * `GET /api/limits`; nothing else states it.
 */

/**
 * Largest *plaintext* file, in bytes. A whole number of MiB.
 *
 * 256 MiB is the largest size seen to go up and come back whole every time it was tried, in
 * Chromium and WebKit, on the local stack and through the house test copy's proxy (2026-12-17).
 * 512 MiB failed to upload in some Chromium runs and Chromium cancels saving a download at about
 * 976 MiB, so do not raise it without measuring again. Firefox is unmeasured.
 */
export const MAX_FILE_BYTES = 256 * 1024 * 1024;

/**
 * Mirror of the content format (v1). Must match CHUNK_SIZE and GCM_TAG_BYTES in
 * client/src/services/crypto.service.ts.
 */
export const CONTENT_CHUNK_BYTES = 1024 * 1024;
export const CONTENT_TAG_BYTES = 16;

/** Size of the ciphertext for a plaintext of this size: one tag per chunk, at least one chunk. */
export function encryptedSizeFor(plain: number): number {
  return plain + CONTENT_TAG_BYTES * Math.max(1, Math.ceil(plain / CONTENT_CHUNK_BYTES));
}

/** Inverse of encryptedSizeFor. */
export function plaintextSizeFor(encrypted: number): number {
  const chunks = Math.max(1, Math.ceil(encrypted / (CONTENT_CHUNK_BYTES + CONTENT_TAG_BYTES)));
  return Math.max(0, encrypted - CONTENT_TAG_BYTES * chunks);
}

export const MAX_ENCRYPTED_BYTES = encryptedSizeFor(MAX_FILE_BYTES);

/** True for a size real ciphertext can have, whose plaintext is within the limit. */
export function isAllowedEncryptedSize(n: number): boolean {
  if (!Number.isInteger(n) || n < 0) return false;
  const plain = plaintextSizeFor(n);
  return encryptedSizeFor(plain) === n && plain <= MAX_FILE_BYTES;
}

/** "1 GB", "1.5 GB", "768 MB": binary units, labelled the way the client labels them. */
export function formatLimit(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  if (bytes <= 0) return '0 B';
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${Math.round((bytes / 1024 ** i) * 100) / 100} ${units[i]}`;
}
