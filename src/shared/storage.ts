import { createEmptyState, validateAndNormalizeState } from './tree';
import {
  SCHEMA_VERSION,
  type AccountState,
  type ExportPayload,
  type StorageMode
} from './types';

export const SYNC_QUOTA_BYTES = 102400;
export const SAFE_SYNC_BUDGET_BYTES = 92000;
export const CHUNK_MAX_BYTES = 6400;

const KEY_PREFIX = 'gfe_v1_';
const LAST_ACCOUNT_KEY = 'gfe_v1_last_account';
const TEXT_ENCODER = new TextEncoder();

interface SyncMeta {
  schemaVersion: number;
  chunkCount: number;
  updatedAt: number;
  writeId: string;
}

interface LocalEnvelope {
  state: AccountState;
  storageMode: StorageMode;
  accountLabel?: string;
  updatedAt: number;
  writeId: string;
}

export interface StorageAreaLike {
  get(keys?: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
  getBytesInUse?(keys?: string | string[] | null): Promise<number>;
}

export interface StorageBackend {
  sync: StorageAreaLike;
  local: StorageAreaLike;
  onSyncChanged?: (listener: (changes: Record<string, { newValue?: unknown }>) => void) => () => void;
}

export function utf8ByteLength(str: string): number {
  return TEXT_ENCODER.encode(str).length;
}

/**
 * Splits a string into UTF-8 codepoint-safe chunks where the JSON-serialized
 * representation fits comfortably under Chrome's 8,192-byte per-item quota.
 */
export function splitIntoByteChunks(payload: string, maxBytes = CHUNK_MAX_BYTES): string[] {
  if (!payload) return [''];
  const chunks: string[] = [];
  let start = 0;

  while (start < payload.length) {
    // Upper bound on character slice: at most maxBytes chars (each char >= 1 UTF-8 byte)
    let end = Math.min(payload.length, start + maxBytes);

    // Avoid splitting a UTF-16 surrogate pair
    if (end < payload.length) {
      const code = payload.charCodeAt(end - 1);
      if (code >= 0xd800 && code <= 0xdbff) {
        end -= 1;
      }
    }

    // Shrink slice until both raw UTF-8 and JSON-escaped byte lengths fit inside maxBytes
    let slice = payload.slice(start, end);
    while (slice.length > 1 && utf8ByteLength(JSON.stringify(slice)) > maxBytes) {
      const ratio = maxBytes / utf8ByteLength(JSON.stringify(slice));
      const nextLen = Math.max(1, Math.floor(slice.length * ratio * 0.92));
      end = start + nextLen;
      const code = payload.charCodeAt(end - 1);
      if (code >= 0xd800 && code <= 0xdbff && end > start + 1) {
        end -= 1;
      }
      slice = payload.slice(start, end);
    }

    chunks.push(slice);
    start = end;
  }

  return chunks;
}

export function reassembleChunks(chunks: ReadonlyArray<string>): string {
  return chunks.join('');
}

export function createExportPayload(
  state: AccountState,
  accountKey: string,
  accountLabel: string
): ExportPayload {
  return {
    app: 'gemini-folders',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: Date.now(),
    accountKey,
    accountLabel,
    state: validateAndNormalizeState(state)
  };
}

export function parseImportPayload(rawJson: string): AccountState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup structure');
  }

  const record = parsed as Record<string, unknown>;
  if (record.app === 'gemini-folders' && record.state && typeof record.state === 'object') {
    return validateAndNormalizeState(record.state);
  }

  if (Array.isArray(record.folders) && record.chats && typeof record.chats === 'object') {
    return validateAndNormalizeState(record);
  }

  throw new Error('Unrecognized Gemini Folders backup format');
}

function metaKeyFor(accountKey: string): string {
  return `${KEY_PREFIX}${accountKey}_meta`;
}

function chunkKeyFor(accountKey: string, index: number): string {
  return `${KEY_PREFIX}${accountKey}_c${index}`;
}

function localKeyFor(accountKey: string): string {
  return `${KEY_PREFIX}local_${accountKey}`;
}

function makeWriteId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createChromeStorageBackend(): StorageBackend {
  return {
    sync: chrome.storage.sync,
    local: chrome.storage.local,
    onSyncChanged: (listener) => {
      const handler = (
        changes: Record<string, chrome.storage.StorageChange>,
        areaName: string
      ) => {
        if (areaName !== 'sync') return;
        const mapped: Record<string, { newValue?: unknown }> = {};
        for (const [k, v] of Object.entries(changes)) {
          mapped[k] = { newValue: v.newValue };
        }
        listener(mapped);
      };
      chrome.storage.onChanged.addListener(handler);
      return () => chrome.storage.onChanged.removeListener(handler);
    }
  };
}

export class AccountStore {
  private readonly backend: StorageBackend;
  private readonly recentWriteIds = new Set<string>();

  constructor(backend: StorageBackend = createChromeStorageBackend()) {
    this.backend = backend;
  }

  async load(accountKey: string): Promise<{ state: AccountState; storageMode: StorageMode }> {
    const localKey = localKeyFor(accountKey);
    const metaKey = metaKeyFor(accountKey);

    const [localRes, syncMetaRes] = await Promise.all([
      this.backend.local.get(localKey).catch(() => ({}) as Record<string, unknown>),
      this.backend.sync.get(metaKey).catch(() => ({}) as Record<string, unknown>)
    ]);

    const localEnv = localRes[localKey] as LocalEnvelope | undefined;
    const syncMeta = syncMetaRes[metaKey] as SyncMeta | undefined;

    let syncState: AccountState | null = null;
    if (syncMeta && typeof syncMeta.chunkCount === 'number' && syncMeta.chunkCount > 0) {
      const chunkKeys: string[] = [];
      for (let i = 0; i < syncMeta.chunkCount; i++) {
        chunkKeys.push(chunkKeyFor(accountKey, i));
      }
      const chunkMap = await this.backend.sync.get(chunkKeys).catch(() => ({}) as Record<string, unknown>);
      const parts: string[] = [];
      let complete = true;
      for (const k of chunkKeys) {
        const val = chunkMap[k];
        if (typeof val !== 'string') {
          complete = false;
          break;
        }
        parts.push(val);
      }
      if (complete) {
        try {
          syncState = validateAndNormalizeState(JSON.parse(reassembleChunks(parts)));
        } catch {
          syncState = null;
        }
      }
    }

    if (localEnv?.state && syncState) {
      const normalizedLocal = validateAndNormalizeState(localEnv.state);
      if (localEnv.storageMode === 'local-fallback' && normalizedLocal.updatedAt >= syncState.updatedAt) {
        return { state: normalizedLocal, storageMode: 'local-fallback' };
      }
      if (normalizedLocal.updatedAt > syncState.updatedAt) {
        return { state: normalizedLocal, storageMode: localEnv.storageMode ?? 'sync' };
      }
      return { state: syncState, storageMode: 'sync' };
    }

    if (syncState) {
      return { state: syncState, storageMode: 'sync' };
    }

    if (localEnv?.state) {
      return {
        state: validateAndNormalizeState(localEnv.state),
        storageMode: localEnv.storageMode ?? 'local-fallback'
      };
    }

    return { state: createEmptyState(), storageMode: 'sync' };
  }

  async save(
    accountKey: string,
    state: AccountState,
    accountLabel?: string
  ): Promise<{ storageMode: StorageMode; syncBytesInUse: number }> {
    const normalized = validateAndNormalizeState(state, state.updatedAt || Date.now());
    const writeId = makeWriteId();
    this.trackWriteId(writeId);

    const localKey = localKeyFor(accountKey);
    const json = JSON.stringify(normalized);
    const chunks = splitIntoByteChunks(json, CHUNK_MAX_BYTES);

    // Compute exact serialized byte size for sync budget check
    const metaKey = metaKeyFor(accountKey);
    const meta: SyncMeta = {
      schemaVersion: SCHEMA_VERSION,
      chunkCount: chunks.length,
      updatedAt: normalized.updatedAt,
      writeId
    };

    let estimatedAccountBytes = utf8ByteLength(metaKey) + utf8ByteLength(JSON.stringify(meta));
    const syncItems: Record<string, unknown> = { [metaKey]: meta };
    chunks.forEach((chunk, idx) => {
      const k = chunkKeyFor(accountKey, idx);
      syncItems[k] = chunk;
      estimatedAccountBytes += utf8ByteLength(k) + utf8ByteLength(JSON.stringify(chunk));
    });

    // Save local mirror immediately so data is never lost
    const localEnvelope: LocalEnvelope = {
      state: normalized,
      storageMode: 'sync',
      accountLabel,
      updatedAt: normalized.updatedAt,
      writeId
    };
    await this.backend.local.set({
      [localKey]: localEnvelope,
      [LAST_ACCOUNT_KEY]: { key: accountKey, label: accountLabel ?? accountKey, updatedAt: Date.now() }
    });

    // Check total sync usage before writing if getBytesInUse is available
    const currentSyncBytes = await this.getSyncBytesInUse();
    const prevMetaRes = await this.backend.sync.get(metaKey).catch(() => ({}) as Record<string, unknown>);
    const prevMeta = prevMetaRes[metaKey] as SyncMeta | undefined;
    const prevChunkCount = typeof prevMeta?.chunkCount === 'number' ? prevMeta.chunkCount : 0;

    if (estimatedAccountBytes > SAFE_SYNC_BUDGET_BYTES || currentSyncBytes + estimatedAccountBytes > SYNC_QUOTA_BYTES * 1.15) {
      await this.markLocalFallback(localKey, localEnvelope);
      return { storageMode: 'local-fallback', syncBytesInUse: currentSyncBytes };
    }

    try {
      await this.backend.sync.set(syncItems);

      // Clean up stale chunks if the payload shrank
      if (prevChunkCount > chunks.length) {
        const staleKeys: string[] = [];
        for (let i = chunks.length; i < prevChunkCount; i++) {
          staleKeys.push(chunkKeyFor(accountKey, i));
        }
        if (staleKeys.length > 0) {
          await this.backend.sync.remove(staleKeys).catch(() => undefined);
        }
      }

      const nextBytes = await this.getSyncBytesInUse();
      return { storageMode: 'sync', syncBytesInUse: nextBytes };
    } catch {
      await this.markLocalFallback(localKey, localEnvelope);
      return { storageMode: 'local-fallback', syncBytesInUse: currentSyncBytes };
    }
  }

  async getSyncBytesInUse(): Promise<number> {
    if (typeof this.backend.sync.getBytesInUse === 'function') {
      try {
        return await this.backend.sync.getBytesInUse(null);
      } catch {
        return 0;
      }
    }
    return 0;
  }

  async getLastActiveAccount(): Promise<{ key: string; label: string } | null> {
    const res = await this.backend.local.get(LAST_ACCOUNT_KEY).catch(() => ({}) as Record<string, unknown>);
    const entry = res[LAST_ACCOUNT_KEY] as { key?: string; label?: string } | undefined;
    if (entry?.key) {
      return { key: entry.key, label: entry.label || entry.key };
    }
    return null;
  }

  subscribeExternalChanges(
    accountKey: string,
    onExternalChange: (state: AccountState) => void
  ): () => void {
    if (!this.backend.onSyncChanged) return () => undefined;
    const metaKey = metaKeyFor(accountKey);
    const chunkPrefix = `${KEY_PREFIX}${accountKey}_c`;

    return this.backend.onSyncChanged((changes) => {
      const touched = Object.keys(changes).some((k) => k === metaKey || k.startsWith(chunkPrefix));
      if (!touched) return;

      const metaVal = changes[metaKey]?.newValue as SyncMeta | undefined;
      if (metaVal?.writeId && this.recentWriteIds.has(metaVal.writeId)) {
        return;
      }

      void this.load(accountKey).then(({ state }) => {
        onExternalChange(state);
      });
    });
  }

  private async markLocalFallback(localKey: string, envelope: LocalEnvelope): Promise<void> {
    await this.backend.local.set({
      [localKey]: { ...envelope, storageMode: 'local-fallback' satisfies StorageMode }
    });
  }

  private trackWriteId(writeId: string): void {
    this.recentWriteIds.add(writeId);
    if (this.recentWriteIds.size > 20) {
      const oldest = this.recentWriteIds.values().next().value;
      if (oldest) this.recentWriteIds.delete(oldest);
    }
  }
}
