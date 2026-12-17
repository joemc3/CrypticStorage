# Streaming large files: what it would take

Written 2026-12-17 when the app's file size limit was made honest (256 MiB, `server/src/config/limits.ts`). Not built. The owner said streaming waits until it is needed: "we'll figure out streaming when we have to." This note is the starting point for that day, with the measurements as they stood.

## Why there is a limit at all

The client holds every file whole, in memory, both ways:

- **Upload** (`client/src/services/file.service.ts` `uploadFile`): `CryptoService.encryptFile` reads the File in 1 MiB slices, encrypts each slice, and collects every sealed chunk into one Blob. That Blob is sent with a single axios PUT.
- **Download** (`downloadWithKey`): an axios GET with `responseType: 'arraybuffer'` brings the whole ciphertext into one ArrayBuffer. It is wrapped in a Blob and decrypted into an array of chunks, which becomes another Blob and then a third. That Blob is saved through an object URL and an `<a download>` click (`saveBlob`).

On a download the browser holds the file three or four times over at its peak.

## Measured, 2026-12-17

The local stack on the Mac, with the real UI driven by Playwright 1.64.1, and the house test copy through its proxy. Each run is a single repetition unless a count is given. The full table is in the run's work notes (`.work/limit/measure/RESULTS.md`, not in git).

| Size | Chromium | WebKit | House copy (headless Chromium, through the proxy) |
|---|---|---|---|
| 256 MiB | whole, in three modes | whole (down 23 s) | whole (up 8.6 s, down 4.9 s) |
| 512 MiB | whole in two modes; **upload failed** in two others (`net::ERR_BLOB_OUT_OF_MEMORY` on the PUT, three runs) | whole (down 155 s) | whole (up 12.9 s, down 24.3 s) |
| 768 MiB | whole in two modes; upload failed in two others | whole (down 216 s) | not tried |
| 960 MiB | whole (Chrome) | not tried | not tried |
| 976 MiB to 1990 MiB | up; **download cancelled** | 1 GiB: up, then the page closed before any download | 1 GiB up, download cancelled; 1990 MiB up, no download |
| 3, 4, 5 GiB | never left the browser (`ERR_BLOB_OUT_OF_MEMORY`) | not tried | the same |

- **Chromium cancels saving a download at about 976 MiB and up**, in every mode tried, and at 960 MiB and below it does not. Each time, the GET returned 200 and the app built a decrypted Blob of the full size. So neither the server nor the decryption is at fault, and nor is the 10-second `revokeObjectURL` (turned off on the house copy, never called in the local experiment). What fails is the browser saving a blob: URL of about 1 GB through an anchor. Whether a person's own Chrome does the same was not measured.
- **The house proxy** (Nginx Proxy Manager) refuses a request body over 2,097,152,000 bytes, its default `client_max_body_size 2000m`. The app's own nginx has no limit (`client_max_body_size 0`, request buffering off).
- **Firefox is unmeasured.** It would not start inside the measuring session's sandbox, and nothing was run outside it.
- The measuring browsers took the focus on the owner's desktop and were stopped. Measuring again must happen where no window reaches a person at work (for example the house machine).

## What streaming would take

1. **Upload in pieces.** Encrypt and send chunk by chunk instead of one Blob. Two ways:
   - Send ciphertext ranges of a fixed size (say 64 MiB, a whole number of sealed chunks) as separate PUTs. The server appends to the object or keeps the parts and concatenates them on confirm. With S3 this is multipart upload (`CreateMultipartUpload`, `UploadPart` with presigned part URLs, `CompleteMultipartUpload`), each part at least 5 MiB except the last. The local driver needs an append or part-and-assemble path. The reservation stays as it is (declared `encryptedSize`, quota checked up front), and confirm checks the assembled size.
   - Or a streaming request body (`fetch` with a `ReadableStream` body and `duplex: 'half'`). This needs HTTP/2 or later end to end, and support is uneven (Chromium only, as of this writing). Parts are the safer choice.
   - Resume after a dropped connection comes almost free with parts. A record of which parts landed would let a broken upload continue.
2. **Download in pieces.** Fetch ranges (`Range:` requests against `/files/:id/content`; the local driver and the route need range support, and S3 has it already), decrypt each sealed chunk as it arrives, and write the plaintext out without holding it:
   - **Chromium:** the File System Access API (`showSaveFilePicker` with a writable stream) writes straight to disk.
   - **Firefox and Safari:** they have no save-file stream. The usual way round is a Service Worker that answers a synthetic download URL with a `ReadableStream` (the StreamSaver.js pattern). That has to fit this app's CSP (`worker-src`) and the lock-on-idle model: keys live only in page memory, so the page must feed the worker.
   - Previews (`FilePreview`) can keep the whole-file path under a small cap.
3. **Content format.** None of this changes it. Format v1 already seals 1 MiB chunks with the index and count in the AAD, so chunks can be checked one by one in order and truncation is caught. The total chunk count is needed before the first chunk can be opened, and it can be computed from `encryptedSize`. No new format version, so the `SECURITY.md` rule for format changes does not trigger.
4. **The limit.** Once both directions stream, the limit moves from the browser's memory to the proxy (2,000 MiB per request on the house copy, so the parts must be smaller than that) and the quota. `MAX_FILE_BYTES` stays the one number. Raise it only after measuring every browser again, three times each, with Firefox included.
5. **Tests.** Server: parts out of order, a missing part, a part over its declared size, confirm with the wrong total, range reads at chunk edges. Client: decrypting a stream that stops early must fail, never yield a short file. End to end: a file of several parts goes up and comes back byte for byte. Large sizes in a real browser are measured off this Mac.

## Size of the work

Two or three sittings. The server's parts and ranges plus the client's upload loop make one. The download side with File System Access and the Service Worker fallback makes another. Measuring across browsers is a third, or part of the second.
