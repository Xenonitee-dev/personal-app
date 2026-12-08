/**
 * IndexedDB storage engine for ANOINTED.
 * Stores all structured LifeData in object store "kv" and all binary/compressed media
 * (book covers, knowledge thumbnails, skill portfolio images & files) in object store "media".
 * Includes full bundle export/import so backup JSON files carry everything seamlessly.
 */

import type { LifeData } from '../types/life';

const DB_NAME = 'anointed_life_db_v1';
const DB_VERSION = 1;
const KV_STORE = 'kv';
const MEDIA_STORE = 'media';
const LIFE_DATA_KEY = 'life_data';

export interface MediaAssetRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  createdAt: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryMediaCache = new Map<string, MediaAssetRecord>();

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(KV_STORE)) {
          db.createObjectStore(KV_STORE);
        }
        if (!db.objectStoreNames.contains(MEDIA_STORE)) {
          db.createObjectStore(MEDIA_STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

export async function loadLifeDataFromIdb(): Promise<Partial<LifeData> | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(KV_STORE, 'readonly');
      const store = tx.objectStore(KV_STORE);
      const req = store.get(LIFE_DATA_KEY);
      req.onsuccess = () => {
        const result = req.result;
        resolve(result && typeof result === 'object' ? (result as Partial<LifeData>) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLifeDataToIdb(data: LifeData): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(KV_STORE, 'readwrite');
      const store = tx.objectStore(KV_STORE);
      store.put(data, LIFE_DATA_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function saveMediaAsset(record: MediaAssetRecord): Promise<boolean> {
  memoryMediaCache.set(record.id, record);
  const db = await openDatabase();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE);
      store.put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getMediaAsset(id: string): Promise<MediaAssetRecord | null> {
  if (!id) return null;
  const cached = memoryMediaCache.get(id);
  if (cached) return cached;

  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const store = tx.objectStore(MEDIA_STORE);
      const req = store.get(id);
      req.onsuccess = () => {
        const res = req.result as MediaAssetRecord | undefined;
        if (res) {
          memoryMediaCache.set(res.id, res);
          resolve(res);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function getCachedMediaAsset(id: string | null | undefined): MediaAssetRecord | null {
  if (!id) return null;
  return memoryMediaCache.get(id) ?? null;
}

export async function deleteMediaAsset(id: string): Promise<void> {
  if (!id) return;
  memoryMediaCache.delete(id);
  const db = await openDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listAllMediaAssets(): Promise<MediaAssetRecord[]> {
  const db = await openDatabase();
  if (!db) {
    return Array.from(memoryMediaCache.values());
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const req = tx.objectStore(MEDIA_STORE).getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? (req.result as MediaAssetRecord[]) : [];
        items.forEach((item) => memoryMediaCache.set(item.id, item));
        resolve(items);
      };
      req.onerror = () => resolve(Array.from(memoryMediaCache.values()));
    } catch {
      resolve(Array.from(memoryMediaCache.values()));
    }
  });
}

export async function clearAllMediaAssets(): Promise<void> {
  memoryMediaCache.clear();
  const db = await openDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function restoreMediaBundle(
  bundle: Record<string, MediaAssetRecord> | undefined
): Promise<number> {
  if (!bundle || typeof bundle !== 'object') return 0;
  const entries = Object.values(bundle).filter(
    (item): item is MediaAssetRecord =>
      Boolean(
        item &&
          typeof item.id === 'string' &&
          typeof item.dataUrl === 'string' &&
          item.dataUrl.startsWith('data:')
      )
  );
  if (entries.length === 0) return 0;

  entries.forEach((item) => memoryMediaCache.set(item.id, item));
  const db = await openDatabase();
  if (!db) return entries.length;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE);
      for (const item of entries) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  return entries.length;
}
