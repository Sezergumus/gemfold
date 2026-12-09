import { describe, expect, it } from 'vitest';
import {
  assignChatToFolder,
  assignChatsToFolderBatch,
  canMoveFolder,
  createEmptyState,
  createFolder,
  deleteFolderCascade,
  exportStateToMarkdown,
  filterTreeByQuery,
  getFolderChats,
  getRecursiveChatCount,
  mergeAccountStates,
  moveFolder,
  removeChatFromFolder,
  removeChatsFromFolderBatch,
  reorderChatInFolder,
  setAllFoldersCollapsed,
  syncChatTitles,
  validateAndNormalizeState
} from '../src/shared/tree';

describe('folder tree state', () => {
  it('supports nested folders, move cycle prevention, and recursive counts', () => {
    let state = createEmptyState(100);
    const work = createFolder(state, { id: 'f_work', name: 'Work', color: 'blue' }, 101);
    state = work.state;
    const sub = createFolder(state, { id: 'f_sub', name: 'Backend', parentId: 'f_work' }, 102);
    state = sub.state;
    const other = createFolder(state, { id: 'f_other', name: 'Personal' }, 103);
    state = other.state;

    state = assignChatToFolder(state, { chatId: 'c1', title: 'Coolify', folderId: 'f_sub' }, 104);
    state = assignChatToFolder(state, { chatId: 'c2', title: 'Koru', folderId: 'f_work' }, 105);

    expect(getRecursiveChatCount(state, 'f_work')).toBe(2);
    expect(getRecursiveChatCount(state, 'f_sub')).toBe(1);

    // Cannot move a parent folder into its own descendant or itself
    expect(canMoveFolder(state, 'f_work', 'f_sub')).toBe(false);
    expect(canMoveFolder(state, 'f_work', 'f_work')).toBe(false);
    expect(canMoveFolder(state, 'f_sub', 'f_other')).toBe(true);

    const moved = moveFolder(state, 'f_sub', 'f_other', 0, 106);
    expect(moved.folders.find((f) => f.id === 'f_sub')?.parentId).toBe('f_other');
    expect(getRecursiveChatCount(moved, 'f_other')).toBe(1);
    expect(getRecursiveChatCount(moved, 'f_work')).toBe(1);
  });

  it('cascades folder deletion and uncategorizes all descendant chats', () => {
    let state = createEmptyState();
    state = createFolder(state, { id: 'f1', name: 'Root' }).state;
    state = createFolder(state, { id: 'f2', name: 'Child', parentId: 'f1' }).state;
    state = createFolder(state, { id: 'f3', name: 'Keep' }).state;

    state = assignChatToFolder(state, { chatId: 'c1', title: 'One', folderId: 'f1' });
    state = assignChatToFolder(state, { chatId: 'c2', title: 'Two', folderId: 'f2' });
    state = assignChatToFolder(state, { chatId: 'c3', title: 'Three', folderId: 'f3' });

    const res = deleteFolderCascade(state, 'f1');
    expect(res.removedFolderIds.sort()).toEqual(['f1', 'f2']);
    expect(res.uncategorizedChatIds.sort()).toEqual(['c1', 'c2']);
    expect(res.state.folders.map((f) => f.id)).toEqual(['f3']);
    expect(Object.keys(res.state.chats)).toEqual(['c3']);
  });

  it('moves, reorders, removes, and title-syncs chats cleanly', () => {
    let state = createEmptyState();
    state = createFolder(state, { id: 'f1', name: 'A' }).state;
    state = createFolder(state, { id: 'f2', name: 'B' }).state;

    state = assignChatToFolder(state, { chatId: 'c1', title: 'First', folderId: 'f1' });
    state = assignChatToFolder(state, { chatId: 'c2', title: 'Second', folderId: 'f1' });
    state = assignChatToFolder(state, { chatId: 'c3', title: 'Third', folderId: 'f1' });

    state = reorderChatInFolder(state, 'c3', 0);
    expect(getFolderChats(state, 'f1').map((c) => c.id)).toEqual(['c3', 'c1', 'c2']);

    state = assignChatToFolder(state, { chatId: 'c1', title: 'First', folderId: 'f2' });
    expect(getFolderChats(state, 'f1').map((c) => c.id)).toEqual(['c3', 'c2']);
    expect(getFolderChats(state, 'f2').map((c) => c.id)).toEqual(['c1']);

    state = syncChatTitles(state, [{ id: 'c1', title: 'Renamed First' }]);
    expect(state.chats['c1']?.title).toBe('Renamed First');

    state = removeChatFromFolder(state, 'c1');
    expect(state.chats['c1']).toBeUndefined();
  });

  it('filters tree case-insensitively across Unicode locales and auto-expands matched parents', () => {
    let state = createEmptyState();
    state = createFolder(state, { id: 'f_root', name: 'Work' }).state;
    state = createFolder(state, { id: 'f_sub', name: 'Infra', parentId: 'f_root' }).state;
    state = assignChatToFolder(state, { chatId: 'c1', title: '\u0130stanbul Server Setup', folderId: 'f_sub' });

    const match = filterTreeByQuery(state, 'istanbul');
    expect(match).not.toBeNull();
    expect(match!.visibleChatIds.has('c1')).toBe(true);
    expect(match!.visibleFolderIds.has('f_sub')).toBe(true);
    expect(match!.visibleFolderIds.has('f_root')).toBe(true);
    expect(match!.autoExpandedFolderIds.has('f_root')).toBe(true);
  });

  it('repairs cycles and dangling references during validateAndNormalizeState', () => {
    const broken = {
      schemaVersion: 1,
      folders: [
        { id: 'a', name: 'A', parentId: 'b', color: 'invalid', order: 5 },
        { id: 'b', name: 'B', parentId: 'a', color: 'blue', order: 2 }
      ],
      chats: {
        c1: { id: 'c1', folderId: 'a', title: 'Valid' },
        c2: { id: 'c2', folderId: 'missing', title: 'Orphan' }
      }
    };

    const repaired = validateAndNormalizeState(broken, 500);
    expect(repaired.folders.find((f) => f.id === 'a')?.color).toBe('default');
    // Cycle must be broken so at least one becomes root
    const hasRoot = repaired.folders.some((f) => f.parentId === null);
    expect(hasRoot).toBe(true);
    expect(repaired.chats['c1']).toBeDefined();
    expect(repaired.chats['c2']).toBeUndefined();
  });

  it('batch-assigns and batch-removes chats across folders with clean order normalization', () => {
    let state = createEmptyState(100);
    state = createFolder(state, { id: 'f1', name: 'Source' }, 101).state;
    state = createFolder(state, { id: 'f2', name: 'Target' }, 102).state;
    state = assignChatToFolder(state, { chatId: 'c1', title: 'One', folderId: 'f1' }, 103);
    state = assignChatToFolder(state, { chatId: 'c2', title: 'Two', folderId: 'f1' }, 104);

    // Toggle target collapsed to verify batch move auto-expands target folder
    state = {
      ...state,
      folders: state.folders.map((f) => (f.id === 'f2' ? { ...f, collapsed: true } : f))
    };

    const moved = assignChatsToFolderBatch(
      state,
      [
        { chatId: 'c1', title: 'One' },
        { chatId: 'c3', title: 'Three (from Recent)' }
      ],
      'f2',
      200
    );

    expect(moved.folders.find((f) => f.id === 'f2')?.collapsed).toBe(false);
    expect(getFolderChats(moved, 'f1').map((c) => [c.id, c.order])).toEqual([['c2', 0]]);
    expect(getFolderChats(moved, 'f2').map((c) => [c.id, c.order])).toEqual([
      ['c1', 0],
      ['c3', 1]
    ]);

    const removed = removeChatsFromFolderBatch(moved, ['c1', 'nonexistent'], 300);
    expect(getFolderChats(removed, 'f2').map((c) => [c.id, c.order])).toEqual([['c3', 0]]);
    expect(removeChatsFromFolderBatch(removed, ['missing'], 301)).toBe(removed);
  });

  it('merges backups without overwriting existing folders/chats, toggles all collapsed, and exports markdown', () => {
    let current = createEmptyState(100);
    current = createFolder(current, { id: 'f1', name: 'Work' }, 101).state;
    current = assignChatToFolder(current, { chatId: 'c1', title: 'Existing', folderId: 'f1' }, 102);

    let incoming = createEmptyState(200);
    incoming = createFolder(incoming, { id: 'f1', name: 'Work Duplicate' }, 201).state;
    incoming = createFolder(incoming, { id: 'f2', name: 'Archive', parentId: 'f1' }, 202).state;
    incoming = assignChatToFolder(incoming, { chatId: 'c1', title: 'Duplicate Chat', folderId: 'f2' }, 203);
    incoming = assignChatToFolder(incoming, { chatId: 'c2', title: 'Imported Chat', folderId: 'f2' }, 204);

    const merged = mergeAccountStates(current, incoming, 300);
    expect(merged.addedFolders).toBe(1);
    expect(merged.addedChats).toBe(1);
    expect(merged.state.folders.find((f) => f.id === 'f1')?.name).toBe('Work');
    expect(merged.state.chats['c1']?.folderId).toBe('f1');
    expect(merged.state.chats['c2']?.folderId).toBe('f2');

    const collapsed = setAllFoldersCollapsed(merged.state, true, 301);
    expect(collapsed.folders.every((f) => f.collapsed)).toBe(true);

    const md = exportStateToMarkdown(merged.state);
    expect(md).toContain('## Work');
    expect(md).toContain('### Archive');
    expect(md).toContain('[Imported Chat](https://gemini.google.com/app/c2)');
  });
});
