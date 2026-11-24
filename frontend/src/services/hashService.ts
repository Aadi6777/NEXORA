/**
 * Nexora Hash Service
 * Manages the background Web Worker for SHA-256 calculation and verification.
 * Emits real-time progress events to prevent main-thread UI stutter on large files.
 */

import { getChunk } from './indexedDbCache';

export interface HashProgressCallback {
  (percentage: number): void;
}

let workerInstance: Worker | null = null;
const pendingRequests = new Map<
  string,
  {
    resolve: (hash: string) => void;
    reject: (err: Error) => void;
    onProgress?: HashProgressCallback;
  }
>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('../workers/hashWorker.ts', import.meta.url), {
        type: 'module',
      });
      workerInstance.onmessage = (e: MessageEvent) => {
        const { type, id, percentage, hash, error } = e.data ?? {};
        const pending = pendingRequests.get(id);
        if (!pending) return;

        if (type === 'PROGRESS') {
          if (typeof percentage === 'number' && pending.onProgress) {
            pending.onProgress(percentage);
          }
        } else if (type === 'COMPLETE') {
          pendingRequests.delete(id);
          pending.resolve(hash);
        } else if (type === 'ERROR') {
          pendingRequests.delete(id);
          pending.reject(new Error(error || 'Hash worker failed'));
        }
      };
      workerInstance.onerror = (err) => {
        console.warn('[HashService] Worker encountered an error:', err);
      };
    } catch (err) {
      console.warn('[HashService] Could not initialize Web Worker, falling back to main-thread async digest:', err);
      workerInstance = null;
    }
  }
  return workerInstance;
}

function bytesToHex(bytes: Uint8Array | ArrayBuffer): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Fallback main-thread hashing with non-blocking cooperative yielding (setTimeout).
 */
async function fallbackHashFile(
  file: File,
  chunkSize = 64 * 1024,
  onProgress?: HashProgressCallback
): Promise<string> {
  const totalBytes = file.size;
  const totalChunks = Math.max(1, Math.ceil(totalBytes / chunkSize));
  const chunkHashes: Uint8Array[] = [];

  for (let i = 0; i < totalChunks; i++) {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, totalBytes);
    const buf = await file.slice(start, end).arrayBuffer();
    const digest = await window.crypto.subtle.digest('SHA-256', buf);
    chunkHashes.push(new Uint8Array(digest));

    if (onProgress && (i % 8 === 0 || i === totalChunks - 1)) {
      onProgress(Math.floor(((i + 1) / totalChunks) * 100));
      // Yield to main event loop
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (chunkHashes.length === 1) return bytesToHex(chunkHashes[0]);
  const combined = new Uint8Array(chunkHashes.length * 32);
  for (let i = 0; i < chunkHashes.length; i++) combined.set(chunkHashes[i], i * 32);
  const root = await window.crypto.subtle.digest('SHA-256', combined);
  return bytesToHex(root);
}

/**
 * Fallback main-thread IndexedDB chunk verification with cooperative yielding.
 */
async function fallbackVerifyIdbChunks(
  fileId: string,
  totalChunks: number,
  onProgress?: HashProgressCallback
): Promise<string> {
  const chunkHashes: Uint8Array[] = [];

  for (let i = 0; i < totalChunks; i++) {
    const buf = await getChunk(fileId, i);
    if (!buf) throw new Error(`Chunk ${i} missing from cache during verification`);
    const digest = await window.crypto.subtle.digest('SHA-256', buf);
    chunkHashes.push(new Uint8Array(digest));

    if (onProgress && (i % 8 === 0 || i === totalChunks - 1)) {
      onProgress(Math.floor(((i + 1) / totalChunks) * 100));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (chunkHashes.length === 1) return bytesToHex(chunkHashes[0]);
  const combined = new Uint8Array(chunkHashes.length * 32);
  for (let i = 0; i < chunkHashes.length; i++) combined.set(chunkHashes[i], i * 32);
  const root = await window.crypto.subtle.digest('SHA-256', combined);
  return bytesToHex(root);
}

/**
 * Sender: Compute SHA-256 of an outgoing File in a background Web Worker.
 */
export async function computeFileHash(
  file: File,
  chunkSize = 64 * 1024,
  onProgress?: HashProgressCallback
): Promise<string> {
  const worker = getWorker();
  if (!worker) {
    return fallbackHashFile(file, chunkSize, onProgress);
  }

  const id = 'h_' + Math.random().toString(36).slice(2, 10);
  return new Promise((resolve, reject) => {
    pendingRequests.set(id, { resolve, reject, onProgress });
    worker.postMessage({
      type: 'HASH_FILE',
      id,
      file,
      chunkSize,
    });
  });
}

/**
 * Receiver: Verify SHA-256 of all received IndexedDB chunks in a background Web Worker.
 */
export async function verifyTransferChunks(
  fileId: string,
  totalChunks: number,
  onProgress?: HashProgressCallback
): Promise<string> {
  const worker = getWorker();
  if (!worker) {
    return fallbackVerifyIdbChunks(fileId, totalChunks, onProgress);
  }

  const id = 'v_' + Math.random().toString(36).slice(2, 10);
  return new Promise((resolve, reject) => {
    pendingRequests.set(id, {
      resolve,
      reject: async (err) => {
        // If worker fails to access IDB directly, fallback to streaming from main thread
        try {
          const res = await fallbackVerifyIdbChunks(fileId, totalChunks, onProgress);
          resolve(res);
        } catch {
          reject(err);
        }
      },
      onProgress,
    });

    worker.postMessage({
      type: 'HASH_IDB_CHUNKS',
      id,
      fileId,
      totalChunks,
    });
  });
}
