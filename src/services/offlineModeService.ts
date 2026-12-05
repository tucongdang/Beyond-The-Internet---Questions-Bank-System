import { useEffect, useState } from 'react';
import { geminiKeyService } from './geminiKeyService';

const OFFLINE_MODE_STORAGE_KEY = 'bti_qb_offline_mode';
const LAST_SYNC_STORAGE_KEY = 'bti_qb_offline_last_sync';
const OUTBOX_DB_NAME = 'bti_qb_offline_outbox_db';
const OUTBOX_DB_VERSION = 1;
const OUTBOX_STORE_NAME = 'outbox_mutations';

export type OfflineMutationType =
  | 'LEGAL_DOC_UPSERT'
  | 'LEGAL_DOC_DELETE'
  | 'QUESTION_UPSERT'
  | 'QUESTION_DELETE'
  | 'QUESTION_BATCH_SYNC';

export interface OfflineOutboxItem {
  id: string;
  type: OfflineMutationType;
  payload: any;
  summary?: string;
  createdAt: number;
}

export interface OfflineModeSnapshot {
  isOfflineWorkMode: boolean;
  isNavigatorOnline: boolean;
  isEffectiveOffline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastSyncAt: number | null;
}

type OfflineModeListener = (snapshot: OfflineModeSnapshot) => void;

function readInitialOfflineMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(OFFLINE_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function readInitialLastSync(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_SYNC_STORAGE_KEY);
    if (!raw) return null;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

class OfflineModeService {
  private isOfflineWorkMode: boolean = readInitialOfflineMode();
  private isNavigatorOnline: boolean = typeof navigator !== 'undefined' ? navigator.onLine : true;
  private pendingCount: number = 0;
  private isSyncing: boolean = false;
  private lastSyncAt: number | null = readInitialLastSync();
  private listeners: Set<OfflineModeListener> = new Set();
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isNavigatorOnline = true;
        this.notify();
        if (!this.isOfflineWorkMode && this.pendingCount > 0) {
          this.flushOutbox().catch(() => undefined);
        }
      });

      window.addEventListener('offline', () => {
        this.isNavigatorOnline = false;
        this.notify();
      });

      this.refreshOutboxCount().catch(() => undefined);
    }
  }

  private openDB(): Promise<IDBDatabase> {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return Promise.reject(new Error('IndexedDB không khả dụng.'));
    }
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const req = window.indexedDB.open(OUTBOX_DB_NAME, OUTBOX_DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(OUTBOX_STORE_NAME)) {
          const store = db.createObjectStore(OUTBOX_STORE_NAME, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt', { unique: false });
          store.createIndex('type', 'type', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    return this.dbPromise;
  }

  public getSnapshot(): OfflineModeSnapshot {
    return {
      isOfflineWorkMode: this.isOfflineWorkMode,
      isNavigatorOnline: this.isNavigatorOnline,
      isEffectiveOffline: this.isOfflineWorkMode || !this.isNavigatorOnline,
      pendingCount: this.pendingCount,
      isSyncing: this.isSyncing,
      lastSyncAt: this.lastSyncAt
    };
  }

  public getIsOfflineWorkMode(): boolean {
    return this.isOfflineWorkMode;
  }

  public getIsNavigatorOnline(): boolean {
    return this.isNavigatorOnline;
  }

  public isEffectiveOffline(): boolean {
    return this.isOfflineWorkMode || !this.isNavigatorOnline;
  }

  private notify(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((listener) => {
      try {
        listener(snap);
      } catch {}
    });
  }

  public subscribe(listener: OfflineModeListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setOfflineWorkMode(enabled: boolean): void {
    const next = Boolean(enabled);
    if (this.isOfflineWorkMode === next) return;
    this.isOfflineWorkMode = next;
    try {
      window.localStorage.setItem(OFFLINE_MODE_STORAGE_KEY, String(next));
    } catch {}
    this.notify();

    // Auto-flush outbox when returning online if browser network is available
    if (!next && this.isNavigatorOnline && this.pendingCount > 0) {
      this.flushOutbox().catch(() => undefined);
    }
  }

  public toggleOfflineWorkMode(): boolean {
    const next = !this.isOfflineWorkMode;
    this.setOfflineWorkMode(next);
    return next;
  }

  public async enqueueOfflineMutation(
    type: OfflineMutationType,
    payload: any,
    summary?: string
  ): Promise<OfflineOutboxItem | null> {
    try {
      const db = await this.openDB();
      const item: OfflineOutboxItem = {
        id: `OUTBOX_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type,
        payload,
        summary,
        createdAt: Date.now()
      };

      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(OUTBOX_STORE_NAME, 'readwrite');
        tx.objectStore(OUTBOX_STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });

      await this.refreshOutboxCount();
      return item;
    } catch (err) {
      console.warn('[OfflineModeService] Enqueue warning:', err);
      return null;
    }
  }

  public async getOutboxItems(): Promise<OfflineOutboxItem[]> {
    try {
      const db = await this.openDB();
      return await new Promise<OfflineOutboxItem[]>((resolve, reject) => {
        const tx = db.transaction(OUTBOX_STORE_NAME, 'readonly');
        const req = tx.objectStore(OUTBOX_STORE_NAME).getAll();
        req.onsuccess = () => {
          const items = (req.result || []) as OfflineOutboxItem[];
          items.sort((a, b) => a.createdAt - b.createdAt);
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  public async getPendingCount(): Promise<number> {
    const items = await this.getOutboxItems();
    this.pendingCount = items.length;
    return this.pendingCount;
  }

  public async refreshOutboxCount(): Promise<number> {
    const count = await this.getPendingCount();
    this.notify();
    return count;
  }

  public async removeOutboxItem(id: string): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(OUTBOX_STORE_NAME, 'readwrite');
        tx.objectStore(OUTBOX_STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {}
  }

  public async flushOutbox(): Promise<{ synced: number; failed: number; remaining: number }> {
    if (this.isSyncing) {
      return { synced: 0, failed: 0, remaining: this.pendingCount };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { synced: 0, failed: 0, remaining: this.pendingCount };
    }

    this.isSyncing = true;
    this.notify();

    let synced = 0;
    let failed = 0;

    try {
      const items = await this.getOutboxItems();
      for (const item of items) {
        let succeeded = false;
        try {
          if (item.type === 'LEGAL_DOC_UPSERT') {
            const resp = await fetch('/api/legal-docs/upsert', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...geminiKeyService.getAuthHeaders()
              },
              body: JSON.stringify(item.payload)
            });
            succeeded = resp.ok;
          } else if (item.type === 'LEGAL_DOC_DELETE') {
            const docId = item.payload?.id || '';
            const resp = await fetch(`/api/legal-docs/${encodeURIComponent(docId)}`, {
              method: 'DELETE'
            });
            succeeded = resp.ok || resp.status === 404;
          } else {
            // Question Bank local mutations are already committed to localStorage/IndexedDB
            // and mirrored automatically when connected; verify network reachability before clearing audit entry
            succeeded = typeof navigator === 'undefined' || navigator.onLine;
          }
        } catch {
          succeeded = false;
        }

        if (succeeded) {
          await this.removeOutboxItem(item.id);
          synced++;
        } else {
          failed++;
        }
      }

      if (synced > 0 || (failed === 0 && items.length > 0)) {
        const now = Date.now();
        this.lastSyncAt = now;
        try {
          window.localStorage.setItem(LAST_SYNC_STORAGE_KEY, String(now));
        } catch {}
      }
    } finally {
      this.isSyncing = false;
      await this.refreshOutboxCount();
    }

    return {
      synced,
      failed,
      remaining: this.pendingCount
    };
  }

  public async syncNow(options?: { disableOfflineMode?: boolean }): Promise<{ synced: number; failed: number; remaining: number }> {
    if (options?.disableOfflineMode) {
      this.isOfflineWorkMode = false;
      try {
        window.localStorage.setItem(OFFLINE_MODE_STORAGE_KEY, 'false');
      } catch {}
      this.notify();
    }
    return this.flushOutbox();
  }
}

export const offlineModeService = new OfflineModeService();

export function useOfflineWorkMode() {
  const [snapshot, setSnapshot] = useState<OfflineModeSnapshot>(() =>
    offlineModeService.getSnapshot()
  );

  useEffect(() => {
    const unsub = offlineModeService.subscribe(setSnapshot);
    offlineModeService.refreshOutboxCount().catch(() => undefined);
    return unsub;
  }, []);

  return {
    ...snapshot,
    toggleOfflineWorkMode: () => offlineModeService.toggleOfflineWorkMode(),
    setOfflineWorkMode: (enabled: boolean) => offlineModeService.setOfflineWorkMode(enabled),
    syncNow: (options?: { disableOfflineMode?: boolean }) => offlineModeService.syncNow(options),
    refreshOutboxCount: () => offlineModeService.refreshOutboxCount()
  };
}
