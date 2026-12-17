import { beforeEach, describe, expect, it, vi } from 'vitest';
import CryptoService from './crypto.service';
import ApiService from './api.service';
import StorageService from './storage.service';
import { getMaxFileSize, resetMaxFileSize, uploadFile } from './file.service';

const LIMIT = 1024 ** 3;

/** A file that claims a size without holding the bytes. */
const fileOfSize = (name: string, size: number) => ({ name, size, type: 'video/quicktime' }) as unknown as File;

describe('file size limit', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    resetMaxFileSize();
    StorageService.clearInMemoryData();
    StorageService.setMasterKey(await CryptoService.generateAesKey());
    vi.spyOn(ApiService, 'getLimits').mockResolvedValue({ maxFileSize: LIMIT });
  });

  it('refuses a file one byte over before encrypting or sending anything', async () => {
    const encrypt = vi.spyOn(CryptoService, 'encryptFile');
    const reserve = vi.spyOn(ApiService, 'createUploadUrl');
    const put = vi.spyOn(ApiService, 'uploadContent');
    const progress = vi.fn();

    await expect(uploadFile(fileOfSize('holiday.mov', LIMIT + 1), undefined, progress)).rejects.toThrow('holiday.mov is too large. Files can be at most 1 GB.');

    expect(encrypt).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'failed' }));
  });

  it('names the limit in plain words', async () => {
    await expect(uploadFile(fileOfSize('holiday.mov', Math.round(1.2 * LIMIT)))).rejects.toThrow('holiday.mov is too large. Files can be at most 1 GB.');
  });

  it('lets a file of exactly the limit through to encryption', async () => {
    const stop = new Error('stopped after the check');
    const encrypt = vi.spyOn(CryptoService, 'encryptFile').mockRejectedValue(stop);
    await expect(uploadFile(fileOfSize('big.bin', LIMIT))).rejects.toThrow('stopped after the check');
    expect(encrypt).toHaveBeenCalledOnce();
  });

  it("shows the server's sentence when the server refuses the size", async () => {
    vi.spyOn(CryptoService, 'encryptFile').mockResolvedValue({ encryptedBlob: new Blob([new Uint8Array(32)]), iv: 'AAAAAAAAAAAAAAAA', chunkCount: 1 });
    vi.spyOn(ApiService, 'createUploadUrl').mockRejectedValue({
      message: 'Invalid body',
      statusCode: 422,
      errors: { encryptedSize: ['Files can be at most 256 MB'] },
    });
    await expect(uploadFile(fileOfSize('tab-left-open.bin', 16))).rejects.toThrow('Files can be at most 256 MB');
  });

  it('fetches the limit once and retries after a failure', async () => {
    const get = vi.mocked(ApiService.getLimits);
    expect(await getMaxFileSize()).toBe(LIMIT);
    expect(await getMaxFileSize()).toBe(LIMIT);
    expect(get).toHaveBeenCalledTimes(1);

    resetMaxFileSize();
    get.mockRejectedValueOnce(new Error('offline'));
    await expect(getMaxFileSize()).rejects.toThrow('offline');
    expect(await getMaxFileSize()).toBe(LIMIT);
    expect(get).toHaveBeenCalledTimes(3);
  });
});
