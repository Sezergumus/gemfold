import {
  FOLDER_COLORS,
  SCHEMA_VERSION,
  type AccountState,
  type CategorizedChat,
  type Folder,
  type FolderColorId,
  type LanguagePreference
} from './types';

const VALID_COLOR_IDS = new Set<string>(FOLDER_COLORS.map((c) => c.id));
const VALID_LANGUAGES = new Set<string>(['auto', 'en', 'tr', 'es', 'pt', 'de', 'fr', 'ja', 'ko', 'zh']);

export function createEmptyState(now = Date.now()): AccountState {
  return {
    schemaVersion: SCHEMA_VERSION,
    folders: [],
    chats: {},
    settings: {
      hideCategorizedFromRecent: false,
      language: 'auto'
    },
    updatedAt: now
  };
}

export function generateId(prefix = 'fld'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getFolderById(state: AccountState, folderId: string | null): Folder | undefined {
  if (!folderId) return undefined;
  return state.folders.find((f) => f.id === folderId);
}

export function getChildFolders(state: AccountState, parentId: string | null): Folder[] {
  return state.folders
    .filter((f) => f.parentId === parentId)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

export function getFolderChats(state: AccountState, folderId: string): CategorizedChat[] {
  return Object.values(state.chats)
    .filter((c) => c.folderId === folderId)
    .sort((a, b) => a.order - b.order || a.addedAt - b.addedAt);
}

export function getDescendantFolderIds(state: AccountState, folderId: string): Set<string> {
  const result = new Set<string>();
  const queue: string[] = [folderId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const folder of state.folders) {
      if (folder.parentId === current && !result.has(folder.id)) {
        result.add(folder.id);
        queue.push(folder.id);
      }
    }
  }

  return result;
}

export function getDirectChatCount(state: AccountState, folderId: string): number {
  let count = 0;
  for (const chat of Object.values(state.chats)) {
    if (chat.folderId === folderId) count++;
  }
  return count;
}

export function getRecursiveChatCount(state: AccountState, folderId: string): number {
  const descendants = getDescendantFolderIds(state, folderId);
  descendants.add(folderId);
  let count = 0;
  for (const chat of Object.values(state.chats)) {
    if (descendants.has(chat.folderId)) count++;
  }
  return count;
}

export function getFolderDepth(state: AccountState, folderId: string): number {
  let depth = 0;
  let current = getFolderById(state, folderId);
  const seen = new Set<string>();
  while (current?.parentId && !seen.has(current.id)) {
    seen.add(current.id);
    depth++;
    current = getFolderById(state, current.parentId);
  }
  return depth;
}

export function canMoveFolder(
  state: AccountState,
  folderId: string,
  targetParentId: string | null
): boolean {
  if (!getFolderById(state, folderId)) return false;
  if (targetParentId === null) return true;
  if (targetParentId === folderId) return false;
  if (!getFolderById(state, targetParentId)) return false;
  const descendants = getDescendantFolderIds(state, folderId);
  return !descendants.has(targetParentId);
}

function normalizeFolderOrders(folders: Folder[], parentId: string | null): Folder[] {
  const siblings = folders
    .filter((f) => f.parentId === parentId)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  const orderMap = new Map<string, number>();
  siblings.forEach((f, idx) => orderMap.set(f.id, idx));

  return folders.map((f) => (orderMap.has(f.id) ? { ...f, order: orderMap.get(f.id)! } : f));
}

function normalizeChatOrders(
  chats: Record<string, CategorizedChat>,
  folderId: string
): Record<string, CategorizedChat> {
  const list = Object.values(chats)
    .filter((c) => c.folderId === folderId)
    .sort((a, b) => a.order - b.order || a.addedAt - b.addedAt);
  const next: Record<string, CategorizedChat> = { ...chats };
  list.forEach((c, idx) => {
    next[c.id] = { ...c, order: idx };
  });
  return next;
}

export function createFolder(
  state: AccountState,
  input: { name: string; parentId?: string | null; color?: FolderColorId; id?: string },
  now = Date.now()
): { state: AccountState; folder: Folder } {
  const trimmedName = input.name.trim() || 'New folder';
  const parentId = input.parentId && getFolderById(state, input.parentId) ? input.parentId : null;
  const color: FolderColorId = input.color && VALID_COLOR_IDS.has(input.color) ? input.color : 'default';
  const siblings = getChildFolders(state, parentId);
  const folder: Folder = {
    id: input.id ?? generateId('fld'),
    name: trimmedName,
    parentId,
    color,
    collapsed: false,
    order: siblings.length,
    createdAt: now,
    updatedAt: now
  };

  // If creating inside a collapsed parent, expand the parent so the new folder is visible.
  const folders = state.folders.map((f) =>
    f.id === parentId && f.collapsed ? { ...f, collapsed: false, updatedAt: now } : f
  );
  folders.push(folder);

  return {
    folder,
    state: {
      ...state,
      folders,
      updatedAt: now
    }
  };
}

export function renameFolder(
  state: AccountState,
  folderId: string,
  newName: string,
  now = Date.now()
): AccountState {
  const trimmed = newName.trim();
  if (!trimmed) return state;
  let changed = false;
  const folders = state.folders.map((f) => {
    if (f.id === folderId && f.name !== trimmed) {
      changed = true;
      return { ...f, name: trimmed, updatedAt: now };
    }
    return f;
  });
  return changed ? { ...state, folders, updatedAt: now } : state;
}

export function setFolderColor(
  state: AccountState,
  folderId: string,
  color: FolderColorId,
  now = Date.now()
): AccountState {
  if (!VALID_COLOR_IDS.has(color)) return state;
  let changed = false;
  const folders = state.folders.map((f) => {
    if (f.id === folderId && f.color !== color) {
      changed = true;
      return { ...f, color, updatedAt: now };
    }
    return f;
  });
  return changed ? { ...state, folders, updatedAt: now } : state;
}

export function toggleFolderCollapsed(
  state: AccountState,
  folderId: string,
  collapsed?: boolean,
  now = Date.now()
): AccountState {
  let changed = false;
  const folders = state.folders.map((f) => {
    if (f.id !== folderId) return f;
    const nextCollapsed = collapsed ?? !f.collapsed;
    if (f.collapsed !== nextCollapsed) {
      changed = true;
      return { ...f, collapsed: nextCollapsed, updatedAt: now };
    }
    return f;
  });
  return changed ? { ...state, folders, updatedAt: now } : state;
}

export function moveFolder(
  state: AccountState,
  folderId: string,
  targetParentId: string | null,
  targetIndex?: number,
  now = Date.now()
): AccountState {
  const moving = getFolderById(state, folderId);
  if (!moving) return state;
  if (!canMoveFolder(state, folderId, targetParentId)) return state;

  const oldParentId = moving.parentId;
  const targetSiblings = getChildFolders(state, targetParentId).filter((f) => f.id !== folderId);
  const clampedIndex =
    targetIndex === undefined
      ? targetSiblings.length
      : Math.max(0, Math.min(targetSiblings.length, targetIndex));

  const updatedMoving: Folder = {
    ...moving,
    parentId: targetParentId,
    updatedAt: now
  };

  targetSiblings.splice(clampedIndex, 0, updatedMoving);
  const reorderedTargetMap = new Map<string, Folder>();
  targetSiblings.forEach((f, idx) => {
    reorderedTargetMap.set(f.id, { ...f, order: idx });
  });

  let folders = state.folders.map((f) => {
    if (reorderedTargetMap.has(f.id)) return reorderedTargetMap.get(f.id)!;
    if (targetParentId && f.id === targetParentId && f.collapsed) {
      return { ...f, collapsed: false, updatedAt: now };
    }
    return f;
  });

  if (oldParentId !== targetParentId) {
    folders = normalizeFolderOrders(folders, oldParentId);
  }

  return {
    ...state,
    folders,
    updatedAt: now
  };
}

export function deleteFolderCascade(
  state: AccountState,
  folderId: string,
  now = Date.now()
): { state: AccountState; removedFolderIds: string[]; uncategorizedChatIds: string[] } {
  const target = getFolderById(state, folderId);
  if (!target) {
    return { state, removedFolderIds: [], uncategorizedChatIds: [] };
  }

  const toRemove = getDescendantFolderIds(state, folderId);
  toRemove.add(folderId);

  const folders = normalizeFolderOrders(
    state.folders.filter((f) => !toRemove.has(f.id)),
    target.parentId
  );

  const nextChats: Record<string, CategorizedChat> = {};
  const uncategorizedChatIds: string[] = [];

  for (const [chatId, chat] of Object.entries(state.chats)) {
    if (toRemove.has(chat.folderId)) {
      uncategorizedChatIds.push(chatId);
    } else {
      nextChats[chatId] = chat;
    }
  }

  return {
    removedFolderIds: [...toRemove],
    uncategorizedChatIds,
    state: {
      ...state,
      folders,
      chats: nextChats,
      updatedAt: now
    }
  };
}

export function assignChatToFolder(
  state: AccountState,
  input: { chatId: string; title: string; folderId: string; targetIndex?: number },
  now = Date.now()
): AccountState {
  if (!getFolderById(state, input.folderId)) return state;

  const existing = state.chats[input.chatId];
  const oldFolderId = existing?.folderId ?? null;
  const cleanTitle = input.title.trim() || existing?.title || 'Untitled chat';

  const targetChats = getFolderChats(state, input.folderId).filter((c) => c.id !== input.chatId);
  const clampedIndex =
    input.targetIndex === undefined
      ? targetChats.length
      : Math.max(0, Math.min(targetChats.length, input.targetIndex));

  const updatedChat: CategorizedChat = {
    id: input.chatId,
    folderId: input.folderId,
    title: cleanTitle,
    order: clampedIndex,
    addedAt: existing?.addedAt ?? now,
    updatedAt: now
  };

  targetChats.splice(clampedIndex, 0, updatedChat);

  let nextChats: Record<string, CategorizedChat> = { ...state.chats };
  targetChats.forEach((c, idx) => {
    nextChats[c.id] = { ...c, order: idx };
  });

  if (oldFolderId && oldFolderId !== input.folderId) {
    nextChats = normalizeChatOrders(nextChats, oldFolderId);
  }

  const folders = state.folders.map((f) =>
    f.id === input.folderId && f.collapsed ? { ...f, collapsed: false, updatedAt: now } : f
  );

  return {
    ...state,
    folders,
    chats: nextChats,
    updatedAt: now
  };
}

export function reorderChatInFolder(
  state: AccountState,
  chatId: string,
  targetIndex: number,
  now = Date.now()
): AccountState {
  const existing = state.chats[chatId];
  if (!existing) return state;
  return assignChatToFolder(
    state,
    {
      chatId,
      title: existing.title,
      folderId: existing.folderId,
      targetIndex
    },
    now
  );
}

export function removeChatFromFolder(
  state: AccountState,
  chatId: string,
  now = Date.now()
): AccountState {
  const existing = state.chats[chatId];
  if (!existing) return state;

  const nextChats: Record<string, CategorizedChat> = { ...state.chats };
  delete nextChats[chatId];

  return {
    ...state,
    chats: normalizeChatOrders(nextChats, existing.folderId),
    updatedAt: now
  };
}

export function assignChatsToFolderBatch(
  state: AccountState,
  items: ReadonlyArray<{ chatId: string; title: string }>,
  folderId: string,
  now = Date.now()
): AccountState {
  if (!getFolderById(state, folderId) || items.length === 0) return state;

  const uniqueItems: Array<{ chatId: string; title: string }> = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (!item.chatId || seen.has(item.chatId)) continue;
    seen.add(item.chatId);
    uniqueItems.push(item);
  }
  if (uniqueItems.length === 0) return state;

  const affectedOldFolders = new Set<string>();
  const movingIds = new Set(uniqueItems.map((i) => i.chatId));
  const targetExisting = getFolderChats(state, folderId).filter((c) => !movingIds.has(c.id));

  let nextChats: Record<string, CategorizedChat> = { ...state.chats };
  let nextOrder = targetExisting.length;

  for (const item of uniqueItems) {
    const existing = state.chats[item.chatId];
    if (existing && existing.folderId !== folderId) {
      affectedOldFolders.add(existing.folderId);
    }
    const cleanTitle = item.title.trim() || existing?.title || 'Untitled chat';
    nextChats[item.chatId] = {
      id: item.chatId,
      folderId,
      title: cleanTitle,
      order: nextOrder++,
      addedAt: existing?.addedAt ?? now,
      updatedAt: now
    };
  }

  nextChats = normalizeChatOrders(nextChats, folderId);
  for (const oldFolderId of affectedOldFolders) {
    nextChats = normalizeChatOrders(nextChats, oldFolderId);
  }

  const folders = state.folders.map((f) =>
    f.id === folderId && f.collapsed ? { ...f, collapsed: false, updatedAt: now } : f
  );

  return {
    ...state,
    folders,
    chats: nextChats,
    updatedAt: now
  };
}

export function removeChatsFromFolderBatch(
  state: AccountState,
  chatIds: ReadonlyArray<string>,
  now = Date.now()
): AccountState {
  if (chatIds.length === 0) return state;

  const affectedFolders = new Set<string>();
  let nextChats: Record<string, CategorizedChat> | null = null;

  for (const chatId of chatIds) {
    const existing = state.chats[chatId];
    if (!existing) continue;
    if (!nextChats) nextChats = { ...state.chats };
    affectedFolders.add(existing.folderId);
    delete nextChats[chatId];
  }

  if (!nextChats) return state;

  for (const folderId of affectedFolders) {
    nextChats = normalizeChatOrders(nextChats, folderId);
  }

  return {
    ...state,
    chats: nextChats,
    updatedAt: now
  };
}

export function syncChatTitles(
  state: AccountState,
  observedChats: ReadonlyArray<{ id: string; title: string }>,
  now = Date.now()
): AccountState {
  let changed = false;
  let nextChats: Record<string, CategorizedChat> | null = null;

  for (const obs of observedChats) {
    const existing = state.chats[obs.id];
    const cleanTitle = obs.title.trim();
    if (existing && cleanTitle && existing.title !== cleanTitle) {
      if (!nextChats) nextChats = { ...state.chats };
      nextChats[obs.id] = { ...existing, title: cleanTitle, updatedAt: now };
      changed = true;
    }
  }

  return changed && nextChats ? { ...state, chats: nextChats, updatedAt: now } : state;
}

export interface SearchFilterResult {
  visibleFolderIds: Set<string>;
  visibleChatIds: Set<string>;
  autoExpandedFolderIds: Set<string>;
}

export function filterTreeByQuery(state: AccountState, rawQuery: string): SearchFilterResult | null {
  const query = rawQuery.trim().toLocaleLowerCase('tr');
  if (!query) return null;

  const visibleFolderIds = new Set<string>();
  const visibleChatIds = new Set<string>();
  const autoExpandedFolderIds = new Set<string>();
  const folderById = new Map(state.folders.map((f) => [f.id, f]));

  const includeAncestors = (folderId: string | null) => {
    let curId = folderId;
    const seen = new Set<string>();
    while (curId && !seen.has(curId)) {
      seen.add(curId);
      visibleFolderIds.add(curId);
      const folder = folderById.get(curId);
      if (folder?.parentId) {
        autoExpandedFolderIds.add(folder.parentId);
      }
      curId = folder?.parentId ?? null;
    }
  };

  for (const folder of state.folders) {
    if (folder.name.toLocaleLowerCase('tr').includes(query)) {
      visibleFolderIds.add(folder.id);
      includeAncestors(folder.parentId);
    }
  }

  for (const chat of Object.values(state.chats)) {
    if (chat.title.toLocaleLowerCase('tr').includes(query)) {
      visibleChatIds.add(chat.id);
      autoExpandedFolderIds.add(chat.folderId);
      includeAncestors(chat.folderId);
    }
  }

  return {
    visibleFolderIds,
    visibleChatIds,
    autoExpandedFolderIds
  };
}

/**
 * Validates, repairs, and normalizes an untrusted AccountState (e.g. from storage or JSON import).
 * Breaks any cycles, strips dangling folder/chat references, and normalizes sibling orders.
 */
export function validateAndNormalizeState(raw: unknown, now = Date.now()): AccountState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyState(now);
  }
  const obj = raw as Record<string, unknown>;

  const rawFolders = Array.isArray(obj.folders) ? obj.folders : [];
  const folderMap = new Map<string, Folder>();

  for (let i = 0; i < rawFolders.length; i++) {
    const item = rawFolders[i];
    if (!item || typeof item !== 'object') continue;
    const f = item as Record<string, unknown>;
    const id = typeof f.id === 'string' && f.id.trim() ? f.id.trim() : '';
    const name = typeof f.name === 'string' && f.name.trim() ? f.name.trim() : '';
    if (!id || !name || folderMap.has(id)) continue;

    const colorRaw = typeof f.color === 'string' ? f.color : 'default';
    const color: FolderColorId = VALID_COLOR_IDS.has(colorRaw) ? (colorRaw as FolderColorId) : 'default';

    folderMap.set(id, {
      id,
      name,
      parentId: typeof f.parentId === 'string' && f.parentId.trim() ? f.parentId.trim() : null,
      color,
      collapsed: Boolean(f.collapsed),
      order: typeof f.order === 'number' && Number.isFinite(f.order) ? f.order : i,
      createdAt: typeof f.createdAt === 'number' && Number.isFinite(f.createdAt) ? f.createdAt : now,
      updatedAt: typeof f.updatedAt === 'number' && Number.isFinite(f.updatedAt) ? f.updatedAt : now
    });
  }

  // Repair dangling parents & cycles
  for (const folder of folderMap.values()) {
    if (folder.parentId && !folderMap.has(folder.parentId)) {
      folder.parentId = null;
      continue;
    }
    const visited = new Set<string>([folder.id]);
    let cur = folder.parentId ? folderMap.get(folder.parentId) : undefined;
    while (cur) {
      if (visited.has(cur.id)) {
        folder.parentId = null;
        break;
      }
      visited.add(cur.id);
      cur = cur.parentId ? folderMap.get(cur.parentId) : undefined;
    }
  }

  // Normalize folder sibling orders
  let folders = [...folderMap.values()];
  const parentKeys = new Set<string | null>([null, ...folders.map((f) => f.parentId)]);
  for (const pId of parentKeys) {
    folders = normalizeFolderOrders(folders, pId);
  }

  const rawChats = obj.chats && typeof obj.chats === 'object' ? (obj.chats as Record<string, unknown>) : {};
  let chats: Record<string, CategorizedChat> = {};
  let chatIdx = 0;

  for (const [key, item] of Object.entries(rawChats)) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const id = typeof c.id === 'string' && c.id.trim() ? c.id.trim() : key;
    const folderId = typeof c.folderId === 'string' ? c.folderId : '';
    if (!id || !folderMap.has(folderId)) continue;

    chats[id] = {
      id,
      folderId,
      title: typeof c.title === 'string' && c.title.trim() ? c.title.trim() : 'Untitled chat',
      order: typeof c.order === 'number' && Number.isFinite(c.order) ? c.order : chatIdx,
      addedAt: typeof c.addedAt === 'number' && Number.isFinite(c.addedAt) ? c.addedAt : now,
      updatedAt: typeof c.updatedAt === 'number' && Number.isFinite(c.updatedAt) ? c.updatedAt : now
    };
    chatIdx++;
  }

  for (const folder of folders) {
    chats = normalizeChatOrders(chats, folder.id);
  }

  const rawSettings = obj.settings && typeof obj.settings === 'object' ? (obj.settings as Record<string, unknown>) : {};
  const rawLang = typeof rawSettings.language === 'string' ? rawSettings.language : 'auto';
  const language: LanguagePreference = VALID_LANGUAGES.has(rawLang)
    ? (rawLang as LanguagePreference)
    : 'auto';

  return {
    schemaVersion: SCHEMA_VERSION,
    folders,
    chats,
    settings: {
      hideCategorizedFromRecent: Boolean(rawSettings.hideCategorizedFromRecent),
      language
    },
    updatedAt: typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : now
  };
}

export function setAllFoldersCollapsed(
  state: AccountState,
  collapsed: boolean,
  now = Date.now()
): AccountState {
  let changed = false;
  const folders = state.folders.map((f) => {
    if (f.collapsed !== collapsed) {
      changed = true;
      return { ...f, collapsed, updatedAt: now };
    }
    return f;
  });
  return changed ? { ...state, folders, updatedAt: now } : state;
}

export function mergeAccountStates(
  current: AccountState,
  incoming: AccountState,
  now = Date.now()
): { state: AccountState; addedFolders: number; addedChats: number } {
  const existingFolderIds = new Set(current.folders.map((f) => f.id));
  const mergedFolders = [...current.folders];
  let addedFolders = 0;

  for (const folder of incoming.folders) {
    if (!existingFolderIds.has(folder.id)) {
      existingFolderIds.add(folder.id);
      mergedFolders.push(folder);
      addedFolders++;
    }
  }

  const mergedChats: Record<string, CategorizedChat> = { ...current.chats };
  let addedChats = 0;
  for (const [chatId, chat] of Object.entries(incoming.chats)) {
    if (!mergedChats[chatId] && existingFolderIds.has(chat.folderId)) {
      mergedChats[chatId] = chat;
      addedChats++;
    }
  }

  const normalized = validateAndNormalizeState(
    {
      ...current,
      folders: mergedFolders,
      chats: mergedChats,
      updatedAt: now
    },
    now
  );

  return { state: normalized, addedFolders, addedChats };
}

export function exportStateToMarkdown(
  state: AccountState,
  origin = 'https://gemini.google.com',
  accountIndex?: string | null
): string {
  const prefix = accountIndex ? `/u/${accountIndex}/app/` : '/app/';
  const lines: string[] = ['# Gemini Folders', ''];

  const walk = (parentId: string | null, depth: number) => {
    const folders = getChildFolders(state, parentId);
    for (const folder of folders) {
      const heading = '#'.repeat(Math.min(6, depth + 2));
      lines.push(`${heading} ${folder.name}`);
      const chats = getFolderChats(state, folder.id);
      if (chats.length > 0) {
        for (const chat of chats) {
          lines.push(`- [${chat.title}](${origin}${prefix}${encodeURIComponent(chat.id)})`);
        }
      }
      lines.push('');
      walk(folder.id, depth + 1);
    }
  };

  walk(null, 0);
  return lines.join('\n').trimEnd() + '\n';
}
