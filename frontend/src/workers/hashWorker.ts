/**
 * Nexora Web Worker for non-blocking SHA-256 file hashing & integrity verification.
 * Runs chunked hashing off the main thread so UI stays at 60 FPS even on multi-gigabyte files.
 */

const DB_NAME = 'Nexora_ChunkStorage';
const DB_VERSION = 3;
const STORE_CHUNKS = 'file_chunks';

interface ActiveStream {
  chunkHashes: Uint8Array[];
  totalChunks?: number;
}

const activeStreams = new Map<string, ActiveStream>();

function bytesToHex(bytes: Uint8Array | ArrayBuffer): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function combineChunkHashes(hashes: Uint8Array[]): Promise<string> {
  if (hashes.length === 0) {
    const emptyBuf = await crypto.subtle.digest('SHA-256', new Uint8Array(0));
    return bytesToHex(emptyBuf);
  }
  if (hashes.length === 1) {
    return bytesToHex(hashes[0]);
  }
  // Concatenate all 32-byte chunk hashes and compute final root digest
  const combined = new Uint8Array(hashes.length * 32);
  for (let i = 0; i < hashes.length; i++) {
    combined.set(hashes[i], i * 32);
  }
  const rootDigest = await crypto.subtle.digest('SHA-256', combined);
  return bytesToHex(rootDigest);
}

// -----------------------------------------------------------------------------
// IndexedDB helper inside Web Worker
// -----------------------------------------------------------------------------
function openWorkerDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB unavailable in worker'));
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getChunkFromDb(db: IDBDatabase, fileId: string, chunkIndex: number): Promise<ArrayBuffer | null> {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_CHUNKS], 'readonly');
      const req = tx.objectStore(STORE_CHUNKS).get([fileId, chunkIndex]);
      req.onsuccess = () => {
        const row = req.result;
        resolve(row?.data ?? null);
      };
      req.onerror = () => reject(req.error);
    } catch (err) {
      reject(err);
    }
  });
}

// -----------------------------------------------------------------------------
// Worker Message Handler
// -----------------------------------------------------------------------------
self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  if (!msg || typeof msg !== 'object') return;

  const { type, id } = msg;

  try {
    // 1. SENDER: Hash a File object chunk-by-chunk
    if (type === 'HASH_FILE') {
      const file: File = msg.file;
      const chunkSize = msg.chunkSize || 64 * 1024;
      const totalBytes = file.size;
      const totalChunks = Math.max(1, Math.ceil(totalBytes / chunkSize));
      const chunkHashes: Uint8Array[] = [];

      let bytesProcessed = 0;
      let lastReportedPct = -1;

      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, totalBytes);
        const slice = file.slice(start, end);
        const buf = await slice.arrayBuffer();

        const digest = await crypto.subtle.digest('SHA-256', buf);
        chunkHashes.push(new Uint8Array(digest));
        bytesProcessed += buf.byteLength;

        const pct = Math.floor((bytesProcessed / totalBytes) * 100);
        if (pct !== lastReportedPct || i === totalChunks - 1) {
          lastReportedPct = pct;
          self.postMessage({ type: 'PROGRESS', id, percentage: pct, bytesProcessed, totalBytes });
        }
      }

      const finalHash = await combineChunkHashes(chunkHashes);
      self.postMessage({ type: 'COMPLETE', id, hash: finalHash });
      return;
    }

    // 2. RECEIVER: Read chunks from IndexedDB and verify integrity
    if (type === 'HASH_IDB_CHUNKS') {
      const { fileId, totalChunks } = msg;
      const chunkHashes: Uint8Array[] = [];
      let db: IDBDatabase | null = null;

      try {
        db = await openWorkerDb();
      } catch (dbErr) {
        // Signal that worker cannot open IDB directly, caller will stream chunks
        self.postMessage({ type: 'FALLBACK_REQUIRED', id, error: String(dbErr) });
        return;
      }

      let lastReportedPct = -1;
      for (let i = 0; i < totalChunks; i++) {
        const buf = await getChunkFromDb(db, fileId, i);
        if (!buf) {
          throw new Error(`Chunk ${i} missing from IndexedDB`);
        }
        const digest = await crypto.subtle.digest('SHA-256', buf);
        chunkHashes.push(new Uint8Array(digest));

        const pct = Math.floor(((i + 1) / totalChunks) * 100);
        if (pct !== lastReportedPct || i === totalChunks - 1) {
          lastReportedPct = pct;
          self.postMessage({ type: 'PROGRESS', id, percentage: pct, chunkIndex: i + 1, totalChunks });
        }
      }
      db.close();

      const finalHash = await combineChunkHashes(chunkHashes);
      self.postMessage({ type: 'COMPLETE', id, hash: finalHash });
      return;
    }

    // 3. STREAMING FALLBACK: Receive chunks pushed from main thread
    if (type === 'STREAM_CHUNK') {
      let stream = activeStreams.get(id);
      if (!stream) {
        stream = { chunkHashes: [], totalChunks: msg.totalChunks };
        activeStreams.set(id, stream);
      }
      const digest = await crypto.subtle.digest('SHA-256', msg.data);
      stream.chunkHashes.push(new Uint8Array(digest));

      if (stream.totalChunks) {
        const pct = Math.floor((stream.chunkHashes.length / stream.totalChunks) * 100);
        self.postMessage({ type: 'PROGRESS', id, percentage: pct, chunkIndex: stream.chunkHashes.length, totalChunks: stream.totalChunks });
      }
      return;
    }

    if (type === 'STREAM_FINISH') {
      const stream = activeStreams.get(id);
      if (!stream) throw new Error('Stream not found for finish');
      activeStreams.delete(id);
      const finalHash = await combineChunkHashes(stream.chunkHashes);
      self.postMessage({ type: 'COMPLETE', id, hash: finalHash });
      return;
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    self.postMessage({ type: 'ERROR', id, error: errorMsg });
  }
};
