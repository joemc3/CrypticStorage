import {
  CONTENT_CHUNK_BYTES,
  CONTENT_TAG_BYTES,
  MAX_ENCRYPTED_BYTES,
  MAX_FILE_BYTES,
  encryptedSizeFor,
  formatLimit,
  isAllowedEncryptedSize,
  plaintextSizeFor,
} from '../../src/config/limits';

describe('file size limit', () => {
  it('is a whole number of MiB', () => {
    expect(MAX_FILE_BYTES % (1024 * 1024)).toBe(0);
    expect(MAX_ENCRYPTED_BYTES).toBe(encryptedSizeFor(MAX_FILE_BYTES));
  });

  it('adds one tag per chunk, and one for an empty file', () => {
    expect(encryptedSizeFor(0)).toBe(CONTENT_TAG_BYTES);
    expect(encryptedSizeFor(1)).toBe(1 + CONTENT_TAG_BYTES);
    expect(encryptedSizeFor(CONTENT_CHUNK_BYTES)).toBe(CONTENT_CHUNK_BYTES + CONTENT_TAG_BYTES);
    expect(encryptedSizeFor(CONTENT_CHUNK_BYTES + 1)).toBe(CONTENT_CHUNK_BYTES + 1 + 2 * CONTENT_TAG_BYTES);
  });

  it('round-trips plaintext sizes through the encrypted size', () => {
    for (const plain of [0, 1, 100, CONTENT_CHUNK_BYTES - 1, CONTENT_CHUNK_BYTES, CONTENT_CHUNK_BYTES + 1, 3 * CONTENT_CHUNK_BYTES, MAX_FILE_BYTES]) {
      expect(plaintextSizeFor(encryptedSizeFor(plain))).toBe(plain);
    }
  });

  it('allows exactly the limit and nothing above it', () => {
    expect(isAllowedEncryptedSize(encryptedSizeFor(MAX_FILE_BYTES))).toBe(true);
    expect(isAllowedEncryptedSize(encryptedSizeFor(MAX_FILE_BYTES + 1))).toBe(false);
    expect(isAllowedEncryptedSize(MAX_ENCRYPTED_BYTES + 1)).toBe(false);
  });

  it('allows real small sizes and refuses sizes no ciphertext can have', () => {
    expect(isAllowedEncryptedSize(encryptedSizeFor(0))).toBe(true);
    expect(isAllowedEncryptedSize(encryptedSizeFor(CONTENT_CHUNK_BYTES))).toBe(true);
    expect(isAllowedEncryptedSize(encryptedSizeFor(CONTENT_CHUNK_BYTES + 1))).toBe(true);
    expect(isAllowedEncryptedSize(0)).toBe(false);
    expect(isAllowedEncryptedSize(CONTENT_TAG_BYTES - 1)).toBe(false);
    expect(isAllowedEncryptedSize(1.5)).toBe(false);
    expect(isAllowedEncryptedSize(-1)).toBe(false);
  });

  it('formats the limit in the units the app uses', () => {
    expect(formatLimit(1024 ** 3)).toBe('1 GB');
    expect(formatLimit(1.5 * 1024 ** 3)).toBe('1.5 GB');
    expect(formatLimit(768 * 1024 ** 2)).toBe('768 MB');
  });
});
