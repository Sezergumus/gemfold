import './styles.css';
import { getMessages, resolveLocale } from '../shared/i18n';
import { AccountStore, SYNC_QUOTA_BYTES } from '../shared/storage';
import {
  assignChatToFolder,
  assignChatsToFolderBatch,
  createEmptyState,
  createFolder,
  deleteFolderCascade,
  moveFolder,
  removeChatFromFolder,
  removeChatsFromFolderBatch,
  renameFolder,
  setAllFoldersCollapsed,
  setFolderColor,
  syncChatTitles,
  toggleFolderCollapsed
} from '../shared/tree';
import type {
  AccountIdentity,
  AccountState,
  ActiveChatInfo,
  Locale,
  RuntimeMessage,
  StatusResponse,
  StorageMode
} from '../shared/types';
import { DragController } from './dnd';
import { deleteGeminiChatNatively } from './gemini-delete';
import {
  collectAnonymizedDiagnostics,
  detectAccountIdentity,
  findMountInsertionPoint,
  findScrollContainer,
  getActiveChatId,
  getActiveChatTitle,
  getNativeConversations,
  navigateToChat,
  openChatInNewTab,
  syncNativeConversationDom,
  type MountStrategy
} from './gemini-dom';
import { FolderUI, type ChatRef } from './ui';

class GeminiFoldersApp {
  private readonly store = new AccountStore();
  private state: AccountState = createEmptyState();
  private identity: AccountIdentity = { key: 'u_0', source: 'default', label: 'Default account' };
  private storageMode: StorageMode = 'sync';
  private mountStrategy: MountStrategy = 'none';
  private lastPath = window.location.pathname;
  private saveTimer: number | null = null;
  private refreshRaf: number | null = null;
  private unsubscribeSync: (() => void) | null = null;
  private observer: MutationObserver | null = null;
  private urlTimer: number | null = null;
  private lastNativeFingerprint = '';

  private selectMode = false;
  private selectedChats = new Map<string, string>();
  private lastSelectedChatId: string | null = null;

  private readonly ui: FolderUI;
  private readonly dnd: DragController;

  constructor() {
    this.ui = new FolderUI({
      getState: () => this.state,
      getLocale: () => this.getActiveLocale(),
      getActiveChatId: () => getActiveChatId(),
      getSelectMode: () => this.selectMode,
      getSelectedChats: () => this.selectedChats,
      getVisibleChatOrder: () => this.getVisibleChatOrder(),
      onToggleSelectMode: (force) => {
        const next = force ?? !this.selectMode;
        this.selectMode = next;
        if (!next) {
          this.selectedChats.clear();
          this.lastSelectedChatId = null;
        }
        document.body.classList.toggle('gfe-select-mode', this.selectMode);
        this.ui.render();
        this.syncNativeDomOnly();
      },
      onToggleChatSelection: (chatId, title, opts) => {
        this.handleToggleChatSelection(chatId, title, opts);
      },
      onSelectAllVisible: () => {
        for (const item of this.getVisibleChatOrder()) {
          this.selectedChats.set(item.chatId, item.title);
        }
        if (!this.selectMode) {
          this.selectMode = true;
          document.body.classList.toggle('gfe-select-mode', true);
        }
        this.ui.render();
        this.syncNativeDomOnly();
      },
      onClearSelection: () => {
        this.selectedChats.clear();
        this.lastSelectedChatId = null;
        this.ui.render();
        this.syncNativeDomOnly();
      },
      onCreateFolder: (name, parentId, color) => {
        const res = createFolder(this.state, { name, parentId, color });
        this.commitState(res.state);
        return res.folder;
      },
      onRenameFolder: (folderId, name) => {
        this.commitState(renameFolder(this.state, folderId, name));
      },
      onSetFolderColor: (folderId, color) => {
        this.commitState(setFolderColor(this.state, folderId, color));
      },
      onToggleFolderCollapsed: (folderId) => {
        this.commitState(toggleFolderCollapsed(this.state, folderId));
      },
      onDeleteFolder: (folderId) => {
        const folderName = this.state.folders.find((f) => f.id === folderId)?.name ?? '';
        const stateBefore = this.state;
        const { state: next } = deleteFolderCascade(this.state, folderId);
        this.commitState(next);
        return { stateBefore, folderName };
      },
      onAssignChat: (chatId, title, folderId) => {
        this.commitState(assignChatToFolder(this.state, { chatId, title, folderId }));
      },
      onAssignChatsBatch: (items, folderId) => {
        const snapshot = this.state;
        this.commitState(assignChatsToFolderBatch(this.state, items, folderId));
        return snapshot;
      },
      onRemoveChat: (chatId) => {
        this.commitState(removeChatFromFolder(this.state, chatId));
      },
      onRemoveChatsBatch: (chatIds) => {
        const snapshot = this.state;
        this.commitState(removeChatsFromFolderBatch(this.state, chatIds));
        return snapshot;
      },
      onDeleteChatsFromGemini: async (chats, onProgress, signal) => {
        let deleted = 0;
        let skipped = 0;
        let selectorError = false;
        const deletedIds: string[] = [];

        for (let i = 0; i < chats.length; i++) {
          if (signal.aborted) break;
          const chat = chats[i];
          const res = await deleteGeminiChatNatively(chat.chatId, signal);
          if (res.ok) {
            deleted++;
            deletedIds.push(chat.chatId);
            this.selectedChats.delete(chat.chatId);
          } else if (res.reason === 'aborted') {
            break;
          } else {
            skipped++;
            if (res.reason === 'menu-trigger-missing' || res.reason === 'delete-item-missing' || res.reason === 'confirm-missing') {
              selectorError = true;
            }
          }
          onProgress(i + 1, chats.length);
        }

        if (deletedIds.length > 0) {
          this.commitState(removeChatsFromFolderBatch(this.state, deletedIds));
        } else {
          this.ui.render();
          this.syncNativeDomOnly();
        }

        return { deleted, skipped, selectorError };
      },
      onToggleHideRecent: () => {
        this.commitState({
          ...this.state,
          settings: {
            ...this.state.settings,
            hideCategorizedFromRecent: !this.state.settings.hideCategorizedFromRecent
          },
          updatedAt: Date.now()
        });
      },
      onOpenChat: (chatId) => {
        navigateToChat(chatId);
      },
      onOpenChatNewTab: (chatId) => {
        openChatInNewTab(chatId);
      },
      onRestoreSnapshot: (snapshot) => {
        this.commitState({ ...snapshot, updatedAt: Date.now() });
      }
    });

    this.dnd = new DragController({
      getState: () => this.state,
      getScrollContainer: () => findScrollContainer(this.ui.rootEl),
      onDropChatToFolder: (chatId, title, folderId, targetIndex) => {
        this.commitState(assignChatToFolder(this.state, { chatId, title, folderId, targetIndex }));
      },
      onUncategorizeChat: (chatId) => {
        this.commitState(removeChatFromFolder(this.state, chatId));
      },
      onMoveFolder: (folderId, targetParentId, targetIndex) => {
        this.commitState(moveFolder(this.state, folderId, targetParentId, targetIndex));
      },
      onAutoExpandFolder: (folderId) => {
        const folder = this.state.folders.find((f) => f.id === folderId);
        if (folder?.collapsed) {
          this.ui.animateFolderToggle(folderId, true);
          this.commitState(toggleFolderCollapsed(this.state, folderId, false));
        }
      }
    });
  }

  async init(): Promise<void> {
    this.identity = detectAccountIdentity();
    await this.loadAccount(this.identity.key);

    this.setupObservers();
    this.setupContextAndKeys();
    this.setupRuntimeMessaging();
    this.refreshDom();
  }

  private handleToggleChatSelection(
    chatId: string,
    title: string,
    opts?: { shiftKey?: boolean; enterSelectMode?: boolean }
  ): void {
    if (opts?.enterSelectMode && !this.selectMode) {
      this.selectMode = true;
      document.body.classList.toggle('gfe-select-mode', true);
    }

    if (opts?.shiftKey && this.lastSelectedChatId && this.lastSelectedChatId !== chatId) {
      const visible = this.getVisibleChatOrder();
      const startIdx = visible.findIndex((c) => c.chatId === this.lastSelectedChatId);
      const endIdx = visible.findIndex((c) => c.chatId === chatId);
      if (startIdx !== -1 && endIdx !== -1) {
        const [from, to] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
        for (let i = from; i <= to; i++) {
          this.selectedChats.set(visible[i].chatId, visible[i].title);
        }
        this.lastSelectedChatId = chatId;
        this.ui.render();
        this.syncNativeDomOnly();
        return;
      }
    }

    if (this.selectedChats.has(chatId)) {
      this.selectedChats.delete(chatId);
    } else {
      this.selectedChats.set(chatId, title);
      this.lastSelectedChatId = chatId;
    }

    this.ui.render();
    this.syncNativeDomOnly();
  }

  private getVisibleChatOrder(): ChatRef[] {
    const out: ChatRef[] = [];
    const seen = new Set<string>();

    const folderRows = this.ui.rootEl.querySelectorAll<HTMLElement>('[data-gfe-chat-row]');
    for (const row of folderRows) {
      const chatId = row.dataset.gfeChatId;
      const title = row.dataset.gfeChatTitle || '';
      if (!chatId || seen.has(chatId)) continue;
      seen.add(chatId);
      out.push({ chatId, title });
    }

    const nativeItems = getNativeConversations();
    for (const conv of nativeItems) {
      if (conv.element.classList.contains('gfe-hidden-in-recent')) continue;
      if (seen.has(conv.id)) continue;
      seen.add(conv.id);
      out.push({ chatId: conv.id, title: conv.title });
    }

    return out;
  }

  private setupContextAndKeys(): void {
    document.addEventListener(
      'contextmenu',
      (e: MouseEvent) => {
        if (e.shiftKey) return;
        const target = e.target;
        if (!(target instanceof Element)) return;

        // 1. Categorized chat row inside #gfe-root
        const folderChatRow = target.closest<HTMLElement>('#gfe-root [data-gfe-chat-row]');
        if (folderChatRow?.dataset.gfeChatId) {
          e.preventDefault();
          e.stopPropagation();
          this.ui.openChatContextMenu(
            folderChatRow.dataset.gfeChatId,
            folderChatRow.dataset.gfeChatTitle || '',
            e.clientX,
            e.clientY
          );
          return;
        }

        // 2. Native Gemini conversation item in Recent list
        const nativeItem = target.closest<HTMLElement>(
          'gem-nav-list-item[data-test-id="conversation"], .gfe-native-conv-item'
        );
        if (nativeItem?.dataset.gfeChatId) {
          e.preventDefault();
          e.stopPropagation();
          this.ui.openChatContextMenu(
            nativeItem.dataset.gfeChatId,
            nativeItem.dataset.gfeChatTitle || '',
            e.clientX,
            e.clientY
          );
          return;
        }

        // 3. Folder row inside #gfe-root
        const folderRow = target.closest<HTMLElement>('#gfe-root [data-gfe-folder-row]');
        if (folderRow?.dataset.gfeFolderId) {
          e.preventDefault();
          e.stopPropagation();
          this.ui.openFolderContextMenu(folderRow.dataset.gfeFolderId, e.clientX, e.clientY);
        }
      },
      true
    );

    document.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.selectMode && !this.ui.hasOpenOverlay()) {
        this.selectMode = false;
        this.selectedChats.clear();
        this.lastSelectedChatId = null;
        document.body.classList.toggle('gfe-select-mode', false);
        this.ui.render();
        this.syncNativeDomOnly();
      }
    });
  }

  private async loadAccount(accountKey: string): Promise<void> {
    this.unsubscribeSync?.();
    const loaded = await this.store.load(accountKey);
    this.state = loaded.state;
    this.storageMode = loaded.storageMode;

    this.unsubscribeSync = this.store.subscribeExternalChanges(accountKey, (externalState) => {
      this.state = externalState;
      this.ui.render();
      this.syncNativeDomOnly();
    });
  }

  private commitState(nextState: AccountState): void {
    this.state = nextState;
    this.ui.render();
    this.syncNativeDomOnly();
    this.scheduleSave();
  }

  private scheduleSave(): void {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
    }
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void this.store.save(this.identity.key, this.state, this.identity.label).then((res) => {
        this.storageMode = res.storageMode;
      });
    }, 250);
  }

  private isOwnElement(node: Node | null): boolean {
    if (!(node instanceof Element)) return false;
    return Boolean(
      node.closest(
        '#gfe-root, #gfe-portal, .gfe-native-check, .gfe-native-move-btn, .gfe-native-folder-dot, .gfe-drag-ghost'
      )
    );
  }

  private setupObservers(): void {
    this.observer = new MutationObserver((mutations) => {
      const relevant = mutations.some((m) => {
        if (this.isOwnElement(m.target)) return false;
        const nodes = [...m.addedNodes, ...m.removedNodes];
        if (nodes.length > 0 && nodes.every((n) => this.isOwnElement(n))) {
          return false;
        }
        if (!this.ui.rootEl.isConnected) return true;
        return (
          m.target instanceof Element &&
          Boolean(m.target.closest('bard-sidenav, side-navigation-content, infinite-scroller'))
        );
      });

      if (relevant) {
        this.scheduleRefresh();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    window.addEventListener('popstate', () => this.checkRouteOrAccountChange());
    this.urlTimer = window.setInterval(() => {
      this.checkRouteOrAccountChange();
    }, 350);
  }

  private checkRouteOrAccountChange(): void {
    if (window.location.pathname !== this.lastPath) {
      this.lastPath = window.location.pathname;
      this.ui.render();
      this.syncNativeDomOnly();
    }

    const detected = detectAccountIdentity();
    if (detected.key !== this.identity.key) {
      this.identity = detected;
      this.selectedChats.clear();
      this.lastSelectedChatId = null;
      void this.loadAccount(detected.key).then(() => {
        this.refreshDom();
      });
    }
  }

  private scheduleRefresh(): void {
    if (this.refreshRaf !== null) return;
    this.refreshRaf = window.requestAnimationFrame(() => {
      this.refreshRaf = null;
      this.refreshDom();
    });
  }

  private refreshDom(): void {
    const detected = detectAccountIdentity();
    if (detected.key !== this.identity.key && detected.source === 'email-hash') {
      this.identity = detected;
      void this.loadAccount(detected.key).then(() => this.refreshDom());
      return;
    }

    const wasConnected = this.ui.rootEl.isConnected;
    let mountChanged = false;
    const mountTarget = findMountInsertionPoint();
    if (mountTarget) {
      this.mountStrategy = mountTarget.strategy;
      this.ui.rootEl.dataset.gfeMount = mountTarget.strategy;
      const alreadyPlaced =
        this.ui.rootEl.parentElement === mountTarget.parent &&
        this.ui.rootEl.nextElementSibling === mountTarget.referenceNode;
      if (!alreadyPlaced) {
        mountTarget.parent.insertBefore(this.ui.rootEl, mountTarget.referenceNode);
        mountChanged = true;
      }
    }

    const nativeConvs = getNativeConversations();
    const titleSynced = syncChatTitles(this.state, nativeConvs);
    if (titleSynced !== this.state) {
      this.state = titleSynced;
      this.scheduleSave();
    }

    const fingerprint = nativeConvs.map((c) => `${c.id}:${c.title}`).join('|');
    const shouldRenderUi =
      !wasConnected || mountChanged || titleSynced !== this.state || fingerprint !== this.lastNativeFingerprint;
    this.lastNativeFingerprint = fingerprint;

    if (shouldRenderUi) {
      this.ui.render();
    }
    this.syncNativeDomOnly(nativeConvs);
    this.observer?.takeRecords();
  }

  private getActiveLocale(): Locale {
    return resolveLocale(this.state.settings.language, document.documentElement.lang);
  }

  private getActiveChatInfo(): ActiveChatInfo | null {
    const id = getActiveChatId();
    if (!id) return null;
    const categorized = this.state.chats[id];
    const domTitle = getActiveChatTitle(id);
    return {
      id,
      title: domTitle || categorized?.title || id,
      folderId: categorized?.folderId ?? null
    };
  }

  private syncNativeDomOnly(preloadedConvs = getNativeConversations()): void {
    const msg = getMessages(this.getActiveLocale());
    syncNativeConversationDom({
      conversations: preloadedConvs,
      categorizedChats: this.state.chats,
      folders: this.state.folders,
      hideCategorized: this.state.settings.hideCategorizedFromRecent,
      moveLabel: msg.moveToFolder,
      selectLabel: msg.selectChat,
      selectedIds: this.selectedChats,
      onQuickMoveClick: (chatId, title, triggerBtn) => {
        this.ui.openMoveToFolderPopover(chatId, title, triggerBtn);
      },
      onToggleSelect: (chatId, title, e) => {
        this.handleToggleChatSelection(chatId, title, {
          shiftKey: e.shiftKey,
          enterSelectMode: true
        });
      }
    });
    this.observer?.takeRecords();
  }

  private setupRuntimeMessaging(): void {
    chrome.runtime.onMessage.addListener(
      (message: RuntimeMessage, _sender, sendResponse: (res: unknown) => void) => {
        if (!message || typeof message !== 'object') return;

        if (message.type === 'GFE_GET_STATUS') {
          void this.buildStatusResponse().then(sendResponse);
          return true;
        }

        if (message.type === 'GFE_GET_DIAGNOSTICS') {
          const diag = collectAnonymizedDiagnostics({
            mounted: this.ui.rootEl.isConnected,
            mountStrategy: this.mountStrategy,
            categorizedCount: Object.keys(this.state.chats).length,
            folderCount: this.state.folders.length,
            accountSource: this.identity.source,
            storageMode: this.storageMode,
            locale: this.getActiveLocale()
          });
          sendResponse({ ok: true, diagnostics: diag });
          return false;
        }

        if (message.type === 'GFE_SET_HIDE_RECENT') {
          this.commitState({
            ...this.state,
            settings: {
              ...this.state.settings,
              hideCategorizedFromRecent: Boolean(message.hide)
            },
            updatedAt: Date.now()
          });
          sendResponse({ ok: true });
          return false;
        }

        if (message.type === 'GFE_SET_LANGUAGE') {
          this.commitState({
            ...this.state,
            settings: {
              ...this.state.settings,
              language: message.language
            },
            updatedAt: Date.now()
          });
          sendResponse({ ok: true });
          return false;
        }

        if (message.type === 'GFE_ASSIGN_ACTIVE_CHAT') {
          if (message.folderId) {
            this.commitState(
              assignChatToFolder(this.state, {
                chatId: message.chatId,
                title: message.title,
                folderId: message.folderId
              })
            );
          } else {
            this.commitState(removeChatFromFolder(this.state, message.chatId));
          }
          sendResponse({ ok: true });
          return false;
        }

        if (message.type === 'GFE_OPEN_CHAT') {
          navigateToChat(message.chatId);
          sendResponse({ ok: true });
          return false;
        }

        if (message.type === 'GFE_EXPAND_COLLAPSE_ALL') {
          this.commitState(setAllFoldersCollapsed(this.state, Boolean(message.collapsed)));
          sendResponse({ ok: true });
          return false;
        }

        if (message.type === 'GFE_RELOAD_STATE') {
          void this.loadAccount(this.identity.key).then(() => {
            this.refreshDom();
            sendResponse({ ok: true });
          });
          return true;
        }
      }
    );
  }

  private async buildStatusResponse(): Promise<StatusResponse> {
    const syncBytesInUse = await this.store.getSyncBytesInUse();
    return {
      ok: true,
      identity: this.identity,
      state: this.state,
      storageMode: this.storageMode,
      syncBytesInUse,
      syncQuotaBytes: SYNC_QUOTA_BYTES,
      activeChat: this.getActiveChatInfo(),
      health: collectAnonymizedDiagnostics({
        mounted: this.ui.rootEl.isConnected,
        mountStrategy: this.mountStrategy,
        categorizedCount: Object.keys(this.state.chats).length,
        folderCount: this.state.folders.length,
        accountSource: this.identity.source,
        storageMode: this.storageMode,
        locale: this.getActiveLocale()
      })
    };
  }

  destroy(): void {
    this.observer?.disconnect();
    if (this.urlTimer !== null) window.clearInterval(this.urlTimer);
    if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
    if (this.refreshRaf !== null) window.cancelAnimationFrame(this.refreshRaf);
    this.unsubscribeSync?.();
    this.dnd.destroy();
    this.ui.destroy();
    document.body.classList.remove('gfe-select-mode');
  }
}

const g = window as unknown as { __gfeApp?: GeminiFoldersApp };
if (!g.__gfeApp) {
  const app = new GeminiFoldersApp();
  g.__gfeApp = app;
  void app.init();
}
