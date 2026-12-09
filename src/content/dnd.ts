import { canMoveFolder, getFolderById } from '../shared/tree';
import type { AccountState } from '../shared/types';
import { createSvgIcon } from '../shared/icons';

export type DragPayload =
  | { kind: 'chat'; chatId: string; title: string; sourceFolderId: string | null }
  | { kind: 'folder'; folderId: string; title: string; isNested: boolean };

type DropTarget =
  | { kind: 'folder'; folderId: string; position: 'inside' | 'before' | 'after'; el: HTMLElement }
  | { kind: 'chat-slot'; folderId: string; index: number; position: 'before' | 'after'; el: HTMLElement }
  | { kind: 'root'; el: HTMLElement }
  | { kind: 'uncategorize'; el: HTMLElement };

export interface DragCallbacks {
  getState: () => AccountState;
  getScrollContainer: () => HTMLElement | null;
  onDropChatToFolder: (chatId: string, title: string, folderId: string, targetIndex?: number) => void;
  onUncategorizeChat: (chatId: string) => void;
  onMoveFolder: (folderId: string, targetParentId: string | null, targetIndex?: number) => void;
  onAutoExpandFolder: (folderId: string) => void;
}

const DRAG_THRESHOLD_PX = 6;
const AUTO_EXPAND_DELAY_MS = 550;
const EDGE_SCROLL_ZONE_PX = 44;
const EDGE_SCROLL_MAX_SPEED = 11;

export class DragController {
  private readonly callbacks: DragCallbacks;
  private pending: {
    payload: DragPayload;
    startX: number;
    startY: number;
    pointerId: number;
    sourceEl: HTMLElement;
  } | null = null;

  private active = false;
  private ghostEl: HTMLElement | null = null;
  private currentTarget: DropTarget | null = null;
  private hoverExpandFolderId: string | null = null;
  private hoverExpandTimer: number | null = null;
  private autoScrollRaf: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor(callbacks: DragCallbacks) {
    this.callbacks = callbacks;
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);

    document.addEventListener('pointerdown', this.handlePointerDown, true);
    document.addEventListener('pointermove', this.handlePointerMove, true);
    document.addEventListener('pointerup', this.handlePointerUp, true);
    document.addEventListener('pointercancel', this.handlePointerUp, true);
    document.addEventListener('keydown', this.handleKeyDown, true);
  }

  destroy(): void {
    this.cancelDrag();
    document.removeEventListener('pointerdown', this.handlePointerDown, true);
    document.removeEventListener('pointermove', this.handlePointerMove, true);
    document.removeEventListener('pointerup', this.handlePointerUp, true);
    document.removeEventListener('pointercancel', this.handlePointerUp, true);
    document.removeEventListener('keydown', this.handleKeyDown, true);
  }

  private handlePointerDown(e: PointerEvent): void {
    if (e.button !== 0 || !e.isPrimary) return;
    if (document.body.classList.contains('gfe-select-mode')) return;
    const target = e.target;
    if (!(target instanceof Element)) return;

    // Ignore interactive buttons, inputs, checkboxes, and Gemini's trailing action buttons
    if (
      target.closest(
        'button, input, textarea, select, [role="button"][aria-haspopup], .hovered-trailing-content, .gfe-no-drag, .gfe-select-check, .gfe-native-check'
      )
    ) {
      return;
    }

    // 1. Folder row inside #gfe-root
    const folderRow = target.closest<HTMLElement>('#gfe-root [data-gfe-folder-row]');
    if (folderRow) {
      const folderId = folderRow.dataset.gfeFolderId;
      if (!folderId) return;
      const folder = getFolderById(this.callbacks.getState(), folderId);
      if (!folder) return;
      this.pending = {
        payload: {
          kind: 'folder',
          folderId: folder.id,
          title: folder.name,
          isNested: folder.parentId !== null
        },
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
        sourceEl: folderRow
      };
      return;
    }

    // 2. Categorized chat row inside #gfe-root
    const folderChatRow = target.closest<HTMLElement>('#gfe-root [data-gfe-chat-row]');
    if (folderChatRow) {
      const chatId = folderChatRow.dataset.gfeChatId;
      const sourceFolderId = folderChatRow.dataset.gfeFolderId ?? null;
      const title = folderChatRow.dataset.gfeChatTitle ?? '';
      if (!chatId) return;
      this.pending = {
        payload: { kind: 'chat', chatId, title, sourceFolderId },
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
        sourceEl: folderChatRow
      };
      return;
    }

    // 3. Native conversation item in Gemini's Recent list
    const nativeItem = target.closest<HTMLElement>(
      'gem-nav-list-item[data-test-id="conversation"], .gfe-native-conv-item'
    );
    if (nativeItem && nativeItem.dataset.gfeChatId) {
      this.pending = {
        payload: {
          kind: 'chat',
          chatId: nativeItem.dataset.gfeChatId,
          title: nativeItem.dataset.gfeChatTitle || '',
          sourceFolderId: null
        },
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
        sourceEl: nativeItem
      };
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.pending) return;
    if (e.pointerId !== this.pending.pointerId) return;

    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (!this.active) {
      const dist = Math.hypot(e.clientX - this.pending.startX, e.clientY - this.pending.startY);
      if (dist < DRAG_THRESHOLD_PX) return;
      this.startDrag();
    }

    this.positionGhost(e.clientX, e.clientY);
    this.updateDropTarget(e.clientX, e.clientY);
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.pending) return;
    if (e.pointerId !== this.pending.pointerId) return;

    const wasActive = this.active;
    const payload = this.pending.payload;
    const target = this.currentTarget;

    this.cleanupDragState();

    if (!wasActive) return;

    // Suppress the synthetic click that follows pointerup so chats aren't navigated accidentally
    const blockClick = (clickEvt: MouseEvent) => {
      clickEvt.preventDefault();
      clickEvt.stopPropagation();
    };
    document.addEventListener('click', blockClick, { capture: true, once: true });
    window.setTimeout(() => {
      document.removeEventListener('click', blockClick, { capture: true });
    }, 80);

    if (target) {
      this.commitDrop(payload, target);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && (this.active || this.pending)) {
      e.preventDefault();
      e.stopPropagation();
      this.cancelDrag();
    }
  }

  private startDrag(): void {
    if (!this.pending) return;
    this.active = true;
    const { payload, sourceEl } = this.pending;

    sourceEl.classList.add('gfe-drag-source');
    document.body.classList.add('gfe-is-dragging');
    if (payload.kind === 'chat' && payload.sourceFolderId) {
      document.body.classList.add('gfe-dragging-categorized-chat');
    }
    if (payload.kind === 'folder' && payload.isNested) {
      document.body.classList.add('gfe-dragging-nested-folder');
    }

    window.getSelection()?.removeAllRanges();

    const ghost = document.createElement('div');
    ghost.className = 'gfe-drag-ghost';
    ghost.appendChild(createSvgIcon(payload.kind === 'folder' ? 'folder' : 'chat', 14));
    const label = document.createElement('span');
    label.className = 'gfe-drag-ghost-text';
    label.textContent = payload.title || 'Chat';
    ghost.appendChild(label);
    document.body.appendChild(ghost);
    this.ghostEl = ghost;
    this.positionGhost(this.lastPointerX, this.lastPointerY);
    this.startAutoScrollLoop();
  }

  private positionGhost(x: number, y: number): void {
    if (!this.ghostEl) return;
    this.ghostEl.style.transform = `translate3d(${Math.round(x + 14)}px, ${Math.round(y + 12)}px, 0)`;
  }

  private updateDropTarget(clientX: number, clientY: number): void {
    if (!this.pending) return;
    const payload = this.pending.payload;
    const elUnder = document.elementFromPoint(clientX, clientY);
    const next = elUnder ? this.resolveDropTarget(payload, elUnder, clientY) : null;

    if (
      this.currentTarget?.el !== next?.el ||
      this.currentTarget?.kind !== next?.kind ||
      (this.currentTarget && 'position' in this.currentTarget && next && 'position' in next && this.currentTarget.position !== next.position)
    ) {
      this.clearTargetHighlight();
      this.currentTarget = next;
      this.applyTargetHighlight(next);
    } else {
      this.currentTarget = next;
    }

    this.ghostEl?.classList.toggle('gfe-ghost-valid', Boolean(next));

    // Hover-to-expand collapsed folders
    const expandId = next?.kind === 'folder' && next.position === 'inside' ? next.folderId : null;
    if (expandId !== this.hoverExpandFolderId) {
      if (this.hoverExpandTimer !== null) {
        window.clearTimeout(this.hoverExpandTimer);
        this.hoverExpandTimer = null;
      }
      this.hoverExpandFolderId = expandId;
      if (expandId) {
        const folder = getFolderById(this.callbacks.getState(), expandId);
        if (folder?.collapsed) {
          this.hoverExpandTimer = window.setTimeout(() => {
            this.callbacks.onAutoExpandFolder(expandId);
            this.hoverExpandTimer = null;
          }, AUTO_EXPAND_DELAY_MS);
        }
      }
    }
  }

  private resolveDropTarget(payload: DragPayload, elUnder: Element, clientY: number): DropTarget | null {
    const state = this.callbacks.getState();

    if (payload.kind === 'chat') {
      // Uncategorize zone (inside #gfe-root or directly onto Recent chat list)
      const uncatZone = elUnder.closest<HTMLElement>('#gfe-root [data-gfe-drop="uncategorize"]');
      if (uncatZone && payload.sourceFolderId) {
        return { kind: 'uncategorize', el: uncatZone };
      }

      const recentList = elUnder.closest<HTMLElement>('div.chat-history-list, conversations-list[data-test-id="all-conversations"]');
      if (recentList && payload.sourceFolderId) {
        return { kind: 'uncategorize', el: recentList };
      }

      const chatRow = elUnder.closest<HTMLElement>('#gfe-root [data-gfe-chat-row]');
      if (chatRow && chatRow.dataset.gfeFolderId && chatRow.dataset.gfeChatOrder !== undefined) {
        const targetChatId = chatRow.dataset.gfeChatId;
        if (targetChatId === payload.chatId) return null;
        const rect = chatRow.getBoundingClientRect();
        const isBefore = clientY < rect.top + rect.height / 2;
        const rowOrder = Number(chatRow.dataset.gfeChatOrder);
        return {
          kind: 'chat-slot',
          folderId: chatRow.dataset.gfeFolderId,
          index: isBefore ? rowOrder : rowOrder + 1,
          position: isBefore ? 'before' : 'after',
          el: chatRow
        };
      }

      const folderRow = elUnder.closest<HTMLElement>('#gfe-root [data-gfe-folder-row]');
      if (folderRow && folderRow.dataset.gfeFolderId) {
        return {
          kind: 'folder',
          folderId: folderRow.dataset.gfeFolderId,
          position: 'inside',
          el: folderRow
        };
      }

      return null;
    }

    // Folder drag
    const rootZone = elUnder.closest<HTMLElement>('#gfe-root [data-gfe-drop="root"]');
    if (rootZone && payload.isNested) {
      return { kind: 'root', el: rootZone };
    }

    const folderRow = elUnder.closest<HTMLElement>('#gfe-root [data-gfe-folder-row]');
    if (!folderRow || !folderRow.dataset.gfeFolderId) return null;

    const targetFolderId = folderRow.dataset.gfeFolderId;
    if (targetFolderId === payload.folderId) return null;

    const targetFolder = getFolderById(state, targetFolderId);
    if (!targetFolder) return null;

    const rect = folderRow.getBoundingClientRect();
    const relY = (clientY - rect.top) / Math.max(1, rect.height);

    let position: 'before' | 'after' | 'inside' = 'inside';
    if (relY < 0.25) position = 'before';
    else if (relY > 0.75) position = 'after';

    const candidateParentId = position === 'inside' ? targetFolder.id : targetFolder.parentId;
    if (!canMoveFolder(state, payload.folderId, candidateParentId)) {
      return null;
    }

    return {
      kind: 'folder',
      folderId: targetFolderId,
      position,
      el: folderRow
    };
  }

  private commitDrop(payload: DragPayload, target: DropTarget): void {
    const state = this.callbacks.getState();

    if (payload.kind === 'chat') {
      if (target.kind === 'uncategorize') {
        this.callbacks.onUncategorizeChat(payload.chatId);
        return;
      }

      if (target.kind === 'folder') {
        this.callbacks.onDropChatToFolder(payload.chatId, payload.title, target.folderId);
        return;
      }

      if (target.kind === 'chat-slot') {
        let idx = target.index;
        const existing = state.chats[payload.chatId];
        if (existing && existing.folderId === target.folderId && existing.order < idx) {
          idx = Math.max(0, idx - 1);
        }
        this.callbacks.onDropChatToFolder(payload.chatId, payload.title, target.folderId, idx);
      }
      return;
    }

    // Folder drop
    if (target.kind === 'root') {
      this.callbacks.onMoveFolder(payload.folderId, null, 0);
      return;
    }

    if (target.kind === 'folder') {
      const targetFolder = getFolderById(state, target.folderId);
      const movingFolder = getFolderById(state, payload.folderId);
      if (!targetFolder || !movingFolder) return;

      if (target.position === 'inside') {
        this.callbacks.onMoveFolder(payload.folderId, targetFolder.id);
        return;
      }

      const targetParentId = targetFolder.parentId;
      let idx = target.position === 'before' ? targetFolder.order : targetFolder.order + 1;
      if (movingFolder.parentId === targetParentId && movingFolder.order < idx) {
        idx = Math.max(0, idx - 1);
      }
      this.callbacks.onMoveFolder(payload.folderId, targetParentId, idx);
    }
  }

  private applyTargetHighlight(target: DropTarget | null): void {
    if (!target) return;
    if (target.kind === 'folder') {
      target.el.classList.add(`gfe-drop-${target.position}`);
    } else if (target.kind === 'chat-slot') {
      target.el.classList.add(`gfe-drop-${target.position}`);
    } else if (target.kind === 'root' || target.kind === 'uncategorize') {
      target.el.classList.add('gfe-drop-zone-active');
    }
  }

  private clearTargetHighlight(): void {
    if (!this.currentTarget) return;
    this.currentTarget.el.classList.remove(
      'gfe-drop-inside',
      'gfe-drop-before',
      'gfe-drop-after',
      'gfe-drop-zone-active'
    );
  }

  private startAutoScrollLoop(): void {
    const tick = () => {
      if (!this.active) return;
      const scroller = this.callbacks.getScrollContainer();
      if (scroller) {
        const rect = scroller.getBoundingClientRect();
        if (
          this.lastPointerX >= rect.left - 30 &&
          this.lastPointerX <= rect.right + 30
        ) {
          if (this.lastPointerY < rect.top + EDGE_SCROLL_ZONE_PX && this.lastPointerY >= rect.top - 40) {
            const factor = Math.min(1, (rect.top + EDGE_SCROLL_ZONE_PX - this.lastPointerY) / EDGE_SCROLL_ZONE_PX);
            scroller.scrollTop -= Math.ceil(factor * EDGE_SCROLL_MAX_SPEED);
          } else if (
            this.lastPointerY > rect.bottom - EDGE_SCROLL_ZONE_PX &&
            this.lastPointerY <= rect.bottom + 40
          ) {
            const factor = Math.min(
              1,
              (this.lastPointerY - (rect.bottom - EDGE_SCROLL_ZONE_PX)) / EDGE_SCROLL_ZONE_PX
            );
            scroller.scrollTop += Math.ceil(factor * EDGE_SCROLL_MAX_SPEED);
          }
        }
      }
      this.autoScrollRaf = window.requestAnimationFrame(tick);
    };
    this.autoScrollRaf = window.requestAnimationFrame(tick);
  }

  private cancelDrag(): void {
    this.cleanupDragState();
  }

  private cleanupDragState(): void {
    this.clearTargetHighlight();
    this.pending?.sourceEl.classList.remove('gfe-drag-source');
    this.pending = null;
    this.active = false;
    this.currentTarget = null;
    this.hoverExpandFolderId = null;

    if (this.hoverExpandTimer !== null) {
      window.clearTimeout(this.hoverExpandTimer);
      this.hoverExpandTimer = null;
    }
    if (this.autoScrollRaf !== null) {
      window.cancelAnimationFrame(this.autoScrollRaf);
      this.autoScrollRaf = null;
    }
    if (this.ghostEl) {
      this.ghostEl.remove();
      this.ghostEl = null;
    }

    document.body.classList.remove(
      'gfe-is-dragging',
      'gfe-dragging-categorized-chat',
      'gfe-dragging-nested-folder'
    );
  }
}
