import { describe, expect, it } from 'vitest';
import {
  AccountStore,
  CHUNK_MAX_BYTES,
  createExportPayload,
  parseImportPayload,
  reassembleChunks,
  splitIntoByteChunks,
  utf8ByteLength,
  type StorageAreaLike,
  type StorageBackend
} from '../src/shared/storage';
import { assignChatToFolder, createEmptyState, createFolder } from '../src/shared/tree';

function createMemoryArea(opts?: { failSetOnQuota?: boolean }): StorageAreaLike & { store: Record<string, unknown> } {
  const store: Record<string, unknown> = {};
  return {
    store,
    async get(keys) {
      if (!keys) return { ...store };
      const list = Array.isArray(keys) ? keys : [keys];
      const out: Record<string, unknown> = {};
      for (const k of list) {
        if (k in store) out[k] = store[k];
      }
      return out;
    },
    async set(items) {
      if (opts?.failSetOnQuota) {
        throw new Error('QUOTA_BYTES quota exceeded');
      }
      Object.assign(store, items);
    },
    async remove(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) delete store[k];
    },
    async getBytesInUse() {
      return utf8ByteLength(JSON.stringify(store));
    }
  };
}

describe('storage chunking, sync & backup', () => {
  it('splits multi-byte UTF-8 and emoji strings cleanly under CHUNK_MAX_BYTES and reassembles identically', () => {
    const sample = 'Multibyte \u011f\u00fc\u015f\u00f6\u00e7\u0131 \u{1F680} folder chunking test! '.repeat(400);
    const chunks = splitIntoByteChunks(sample, 1024);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(utf8ByteLength(JSON.stringify(chunk))).toBeLessThanOrEqual(1024);
    }
    expect(reassembleChunks(chunks)).toBe(sample);
  });

  it('saves across multiple sync chunks, reloads accurately, and cleans up stale chunks when shrinking', async () => {
    const sync = createMemoryArea();
    const local = createMemoryArea();
    const backend: StorageBackend = { sync, local };
    const store = new AccountStore(backend);

    let state = createEmptyState(100);
    state = createFolder(state, { id: 'f1', name: 'Large' }, 101).state;
    for (let i = 0; i < 160; i++) {
      state = assignChatToFolder(
        state,
        {
          chatId: `chat_${i}`,
          title: `Long Multi-Byte Conversation Title \u011f\u00fc\u015f\u00f6\u00e7\u0131 #${i} - Architecture Notes`,
          folderId: 'f1'
        },
        102 + i
      );
    }

    const res1 = await store.save('acct_1', state, 's***r@gmail.com');
    expect(res1.storageMode).toBe('sync');
    const chunkKeysAfterGrow = Object.keys(sync.store).filter((k) => k.startsWith('gfe_v1_acct_1_c'));
    expect(chunkKeysAfterGrow.length).toBeGreaterThan(1);

    const loaded = await store.load('acct_1');
    expect(Object.keys(loaded.state.chats)).toHaveLength(160);

    // Shrink state and verify stale chunks are removed
    const smallState = createFolder(createEmptyState(9999), { id: 'f_only', name: 'Tiny' }, 9999).state;
    await store.save('acct_1', smallState);
    const chunkKeysAfterShrink = Object.keys(sync.store).filter((k) => k.startsWith('gfe_v1_acct_1_c'));
    expect(chunkKeysAfterShrink).toHaveLength(1);
    expect(utf8ByteLength(JSON.stringify(sync.store[chunkKeysAfterShrink[0]]))).toBeLessThanOrEqual(CHUNK_MAX_BYTES);
  });

  it('falls back to local storage gracefully when sync quota throws', async () => {
    const sync = createMemoryArea({ failSetOnQuota: true });
    const local = createMemoryArea();
    const store = new AccountStore({ sync, local });

    let state = createEmptyState(100);
    state = createFolder(state, { id: 'f1', name: 'Offline Safe' }, 200).state;
    state = assignChatToFolder(state, { chatId: 'c1', title: 'Chat 1', folderId: 'f1' }, 201);

    const res = await store.save('acct_q', state);
    expect(res.storageMode).toBe('local-fallback');

    const loaded = await store.load('acct_q');
    expect(loaded.storageMode).toBe('local-fallback');
    expect(loaded.state.folders[0]?.name).toBe('Offline Safe');
    expect(loaded.state.chats['c1']?.title).toBe('Chat 1');
  });

  it('round-trips JSON export and import validation', () => {
    let state = createEmptyState(100);
    state = createFolder(state, { id: 'f1', name: 'Projects', color: 'teal' }, 101).state;
    state = assignChatToFolder(state, { chatId: 'c1', title: 'Webhook', folderId: 'f1' }, 102);

    const exported = createExportPayload(state, 'e_123', 'a***x@gmail.com');
    const parsed = parseImportPayload(JSON.stringify(exported));

    expect(parsed.folders).toHaveLength(1);
    expect(parsed.folders[0]?.color).toBe('teal');
    expect(parsed.chats['c1']?.title).toBe('Webhook');

    expect(() => parseImportPayload('{"bad": true}')).toThrow();
  });
});
