import { createDefaultTheme } from './defaultTheme';
import { normalizeTheme } from './schema';
import type { ThemeConfig } from './types';

const DB_NAME = 'any-t-rex-theme';
const DB_VERSION = 1;
const THEME_KEY = 'active-theme';

export async function openThemeDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('metadata')) {
        db.createObjectStore('metadata');
      }
      if (!db.objectStoreNames.contains('blobs')) {
        db.createObjectStore('blobs');
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadTheme(): Promise<ThemeConfig> {
  try {
    const db = await openThemeDb();
    const data = await getValue(db, 'metadata', THEME_KEY);
    db.close();
    return normalizeTheme(data as Partial<ThemeConfig>);
  } catch {
    return createDefaultTheme();
  }
}

export async function saveTheme(theme: ThemeConfig): Promise<void> {
  const db = await openThemeDb();
  await putValue(db, 'metadata', normalizeTheme(theme), THEME_KEY);
  db.close();
}

export async function saveBlob(blob: Blob): Promise<string> {
  const db = await openThemeDb();
  const id = `blob-${crypto.randomUUID()}`;
  await putValue(db, 'blobs', blob, id);
  db.close();
  return id;
}

export async function loadBlob(id: string): Promise<Blob | undefined> {
  const db = await openThemeDb();
  const blob = (await getValue(db, 'blobs', id)) as Blob | undefined;
  db.close();
  return blob;
}

function getValue(db: IDBDatabase, storeName: string, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function putValue(db: IDBDatabase, storeName: string, value: unknown, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readwrite').objectStore(storeName).put(value, key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

