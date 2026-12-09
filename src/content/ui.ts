import { createSvgIcon, type IconName } from '../shared/icons';
import { getMessages, type Messages } from '../shared/i18n';
import {
  deleteFolderCascade,
  filterTreeByQuery,
  getChildFolders,
  getDescendantFolderIds,
  getFolderById,
  getFolderChats,
  getRecursiveChatCount
} from '../shared/tree';
import {
  FOLDER_COLORS,
  type AccountState,
  type CategorizedChat,
  type Folder,
  type FolderColorId,
  type Locale
} from '../shared/types';
import { isChatLoadedInNativeDom } from './gemini-delete';

export interface ChatRef {
  chatId: string;
  title: string;
}

export interface FolderUiHandlers {
  getState: () => AccountState;
  getLocale: () => Locale;
  getActiveChatId: () => string | null;
  getSelectMode: () => boolean;
  getSelectedChats: () => ReadonlyMap<string, string>;
  getVisibleChatOrder: () => ChatRef[];
  onToggleSelectMode: (force?: boolean) => void;
  onToggleChatSelection: (
    chatId: string,
    title: string,
    opts?: { shiftKey?: boolean; enterSelectMode?: boolean }
  ) => void;
  onSelectAllVisible: () => void;
  onClearSelection: () => void;
  onCreateFolder: (name: string, parentId: string | null, color: FolderColorId) => Folder;
  onRenameFolder: (folderId: string, name: string) => void;
  onSetFolderColor: (folderId: string, color: FolderColorId) => void;
  onToggleFolderCollapsed: (folderId: string) => void;
  onDeleteFolder: (folderId: string) => { stateBefore: AccountState; folderName: string };
  onAssignChat: (chatId: string, title: string, folderId: string) => void;
  onAssignChatsBatch: (items: ReadonlyArray<ChatRef>, folderId: string) => AccountState;
  onRemoveChat: (chatId: string) => void;
  onRemoveChatsBatch: (chatIds: ReadonlyArray<string>) => AccountState;
  onDeleteChatsFromGemini: (
    chats: ReadonlyArray<ChatRef>,
    onProgress: (done: number, total: number) => void,
    signal: AbortSignal
  ) => Promise<{ deleted: number; skipped: number; selectorError: boolean }>;
  onToggleHideRecent: () => void;
  onOpenChat: (chatId: string) => void;
  onOpenChatNewTab: (chatId: string) => void;
  onRestoreSnapshot: (snapshot: AccountState) => void;
}

interface AnchorRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const COLOR_HEX = new Map<FolderColorId, string>(FOLDER_COLORS.map((c) => [c.id, c.hex]));
const MAX_VISUAL_INDENT_DEPTH = 5;

export class FolderUI {
  readonly rootEl: HTMLElement;
  private readonly portalEl: HTMLElement;
  private readonly handlers: FolderUiHandlers;

  private searchOpen = false;
  private searchJustOpened = false;
  private searchQuery = '';
  private animatingFolderToggle: { id: string; expanding: boolean } | null = null;
  private activePopoverCleanup: ((immediate?: boolean) => void) | null = null;
  private activeModalCleanup: ((immediate?: boolean) => void) | null = null;
  private bulkBarEl: HTMLElement | null = null;
  private bulkBarExitTimer: number | null = null;
  private lastBulkBarKey = '';
  private toastTimer: number | null = null;
  private toastEl: HTMLElement | null = null;

  constructor(handlers: FolderUiHandlers) {
    this.handlers = handlers;

    this.rootEl = document.createElement('section');
    this.rootEl.id = 'gfe-root';
    this.rootEl.setAttribute('aria-label', 'Gemini Folders');

    this.portalEl = document.createElement('div');
    this.portalEl.id = 'gfe-portal';
    document.body.appendChild(this.portalEl);
  }

  animateFolderToggle(folderId: string, expanding: boolean): void {
    this.animatingFolderToggle = { id: folderId, expanding };
  }

  hasOpenOverlay(): boolean {
    return Boolean(this.activeModalCleanup || this.activePopoverCleanup);
  }

  destroy(): void {
    this.closePopover(true);
    this.closeModal(true);
    if (this.bulkBarExitTimer !== null) {
      window.clearTimeout(this.bulkBarExitTimer);
      this.bulkBarExitTimer = null;
    }
    this.bulkBarEl?.remove();
    this.bulkBarEl = null;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.rootEl.remove();
    this.portalEl.remove();
  }

  render(): void {
    const state = this.handlers.getState();
    const msg = getMessages(this.handlers.getLocale());
    const activeChatId = this.handlers.getActiveChatId();
    const selectMode = this.handlers.getSelectMode();
    const selectedChats = this.handlers.getSelectedChats();
    const totalCategorized = Object.keys(state.chats).length;
    const searchFilter = this.searchOpen ? filterTreeByQuery(state, this.searchQuery) : null;

    const activeEl = document.activeElement;
    const wasSearchFocused = activeEl instanceof HTMLInputElement && activeEl.classList.contains('gfe-search-input');
    const selectionStart = wasSearchFocused ? activeEl.selectionStart : null;

    const fragment = document.createDocumentFragment();

    // Header row
    const header = document.createElement('div');
    header.className = 'gfe-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'gfe-header-title-wrap';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'gfe-header-title';
    titleSpan.textContent = msg.foldersTitle;
    titleWrap.appendChild(titleSpan);

    if (state.folders.length > 0) {
      const countPill = document.createElement('span');
      countPill.className = 'gfe-header-count';
      countPill.textContent = `${totalCategorized}`;
      titleWrap.appendChild(countPill);
    }

    const actions = document.createElement('div');
    actions.className = 'gfe-header-actions';

    // Search toggle
    const searchBtn = this.makeIconBtn(
      'search',
      msg.searchToggle,
      () => {
        const opening = !this.searchOpen;
        this.searchOpen = opening;
        this.searchJustOpened = opening;
        if (!this.searchOpen) this.searchQuery = '';
        this.render();
        if (this.searchOpen) {
          this.rootEl.querySelector<HTMLInputElement>('.gfe-search-input')?.focus();
        }
      },
      16
    );
    if (this.searchOpen) searchBtn.classList.add('gfe-active');
    actions.appendChild(searchBtn);

    // Bulk select mode toggle
    const selectBtn = this.makeIconBtn(
      'list-checks',
      selectMode ? msg.selectModeExit : msg.selectModeToggle,
      () => this.handlers.onToggleSelectMode(),
      16
    );
    selectBtn.setAttribute('aria-pressed', String(selectMode));
    if (selectMode) selectBtn.classList.add('gfe-active');
    actions.appendChild(selectBtn);

    // Hide from Recent toggle
    const hideOn = state.settings.hideCategorizedFromRecent;
    const hideBtn = this.makeIconBtn(
      hideOn ? 'eye-off' : 'eye',
      hideOn ? msg.hideRecentOn : msg.hideRecentOff,
      () => this.handlers.onToggleHideRecent(),
      16
    );
    hideBtn.setAttribute('aria-pressed', String(hideOn));
    if (hideOn) hideBtn.classList.add('gfe-active');
    actions.appendChild(hideBtn);

    // New folder button
    const addBtn = this.makeIconBtn(
      'plus',
      msg.newFolder,
      () => {
        this.openCreateFolderModal(null);
      },
      16
    );
    actions.appendChild(addBtn);

    header.append(titleWrap, actions);
    fragment.appendChild(header);

    // Inline search box
    if (this.searchOpen) {
      const searchBox = document.createElement('div');
      searchBox.className = this.searchJustOpened ? 'gfe-search-box gfe-search-entering' : 'gfe-search-box';
      const searchIcon = createSvgIcon('search', 14, 'gfe-search-icon');
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'gfe-search-input';
      input.placeholder = msg.searchPlaceholder;
      input.value = this.searchQuery;
      input.addEventListener('input', () => {
        this.searchQuery = input.value;
        this.render();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.searchOpen = false;
          this.searchQuery = '';
          this.render();
        }
      });

      searchBox.append(searchIcon, input);

      if (this.searchQuery) {
        const clearBtn = this.makeIconBtn(
          'close',
          msg.clearSearch,
          () => {
            this.searchQuery = '';
            this.render();
            this.rootEl.querySelector<HTMLInputElement>('.gfe-search-input')?.focus();
          },
          14
        );
        clearBtn.classList.add('gfe-search-clear');
        searchBox.appendChild(clearBtn);
      }

      fragment.appendChild(searchBox);
    }

    // Contextual drop zone: move nested folder back to root level
    const rootDrop = document.createElement('div');
    rootDrop.className = 'gfe-drop-zone gfe-drop-zone-root';
    rootDrop.dataset.gfeDrop = 'root';
    rootDrop.textContent = msg.dropToRoot;
    fragment.appendChild(rootDrop);

    // Folder tree container
    const treeEl = document.createElement('div');
    treeEl.className = 'gfe-tree';
    treeEl.setAttribute('role', 'tree');

    const rootFolders = getChildFolders(state, null);
    let renderedCount = 0;

    for (const folder of rootFolders) {
      if (searchFilter && !searchFilter.visibleFolderIds.has(folder.id)) continue;
      treeEl.appendChild(
        this.renderFolderBranch(state, folder, 0, activeChatId, selectedChats, searchFilter, msg)
      );
      renderedCount++;
    }

    if (renderedCount === 0) {
      const empty = document.createElement('div');
      empty.className = 'gfe-empty';
      empty.textContent = searchFilter ? msg.noSearchResults : msg.emptyFoldersHint;
      treeEl.appendChild(empty);
    }

    fragment.appendChild(treeEl);

    // Contextual drop zone: uncategorize dragged folder chat
    const uncatDrop = document.createElement('div');
    uncatDrop.className = 'gfe-drop-zone gfe-drop-zone-uncat';
    uncatDrop.dataset.gfeDrop = 'uncategorize';
    uncatDrop.textContent = msg.dropToUncategorize;
    fragment.appendChild(uncatDrop);

    // Divider separating folders from native Recent list
    const divider = document.createElement('div');
    divider.className = 'gfe-bottom-divider';
    if (hideOn && totalCategorized > 0) {
      const subLabel = document.createElement('span');
      subLabel.className = 'gfe-uncat-label';
      subLabel.textContent = msg.recentUncategorizedTitle;
      divider.appendChild(subLabel);
    }
    fragment.appendChild(divider);

    this.rootEl.replaceChildren(fragment);
    this.searchJustOpened = false;
    this.animatingFolderToggle = null;

    if (wasSearchFocused) {
      const nextInput = this.rootEl.querySelector<HTMLInputElement>('.gfe-search-input');
      if (nextInput) {
        nextInput.focus();
        if (selectionStart !== null) {
          nextInput.setSelectionRange(selectionStart, selectionStart);
        }
      }
    }

    this.renderBulkBar();
  }

  private renderFolderBranch(
    state: AccountState,
    folder: Folder,
    depth: number,
    activeChatId: string | null,
    selectedChats: ReadonlyMap<string, string>,
    searchFilter: ReturnType<typeof filterTreeByQuery>,
    msg: Messages
  ): HTMLElement {
    const branch = document.createElement('div');
    branch.className = 'gfe-branch';

    const effectiveDepth = Math.min(depth, MAX_VISUAL_INDENT_DEPTH);
    const isExpanded = searchFilter
      ? searchFilter.autoExpandedFolderIds.has(folder.id) || !folder.collapsed
      : !folder.collapsed;

    const row = document.createElement('div');
    row.className = 'gfe-row gfe-folder-row';
    row.setAttribute('role', 'treeitem');
    row.setAttribute('aria-expanded', String(isExpanded));
    row.dataset.gfeFolderRow = '1';
    row.dataset.gfeFolderId = folder.id;
    row.style.setProperty('--gfe-depth', String(effectiveDepth));

    const isToggling = this.animatingFolderToggle?.id === folder.id;
    const chevronBtn = document.createElement('button');
    chevronBtn.type = 'button';
    const initialChevronExpanded = isToggling ? !isExpanded : isExpanded;
    chevronBtn.className = `gfe-chevron-btn ${initialChevronExpanded ? 'gfe-expanded' : ''}`;
    chevronBtn.setAttribute('aria-label', folder.name);
    chevronBtn.appendChild(createSvgIcon('chevron-right', 14));
    if (isToggling) {
      requestAnimationFrame(() => {
        chevronBtn.classList.toggle('gfe-expanded', isExpanded);
      });
    }

    const folderIconWrap = document.createElement('span');
    folderIconWrap.className = 'gfe-folder-icon';
    folderIconWrap.style.color =
      folder.color === 'default' ? 'var(--gfe-text-muted)' : (COLOR_HEX.get(folder.color) ?? 'var(--gfe-text-muted)');
    folderIconWrap.appendChild(createSvgIcon(isExpanded ? 'folder-open' : 'folder', 16));

    const nameSpan = document.createElement('span');
    nameSpan.className = 'gfe-row-label';
    nameSpan.textContent = folder.name;
    nameSpan.title = folder.name;

    const count = getRecursiveChatCount(state, folder.id);
    const badge = count > 0 ? document.createElement('span') : null;
    if (badge) {
      badge.className = 'gfe-folder-count';
      badge.textContent = String(count);
    }

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'gfe-row-action gfe-no-drag';
    menuBtn.title = msg.folderMenu;
    menuBtn.setAttribute('aria-label', msg.folderMenu);
    menuBtn.setAttribute('aria-haspopup', 'menu');
    menuBtn.appendChild(createSvgIcon('more-vert', 14));
    menuBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.openFolderMenu(folder.id, menuBtn);
    });

    row.addEventListener('click', (e) => {
      if ((e.target as Element).closest('.gfe-row-action')) return;
      this.animateFolderToggle(folder.id, folder.collapsed);
      this.handlers.onToggleFolderCollapsed(folder.id);
    });

    row.append(chevronBtn, folderIconWrap, nameSpan);
    if (badge) row.appendChild(badge);
    row.appendChild(menuBtn);
    branch.appendChild(row);

    if (isExpanded) {
      const childContainer = document.createElement('div');
      childContainer.className =
        isToggling && this.animatingFolderToggle?.expanding
          ? 'gfe-branch-children gfe-branch-entering'
          : 'gfe-branch-children';
      childContainer.setAttribute('role', 'group');
      childContainer.style.setProperty('--gfe-branch-depth', String(effectiveDepth));

      const childFolders = getChildFolders(state, folder.id);
      for (const child of childFolders) {
        if (searchFilter && !searchFilter.visibleFolderIds.has(child.id)) continue;
        childContainer.appendChild(
          this.renderFolderBranch(state, child, depth + 1, activeChatId, selectedChats, searchFilter, msg)
        );
      }

      const chats = getFolderChats(state, folder.id);
      for (const chat of chats) {
        if (searchFilter && !searchFilter.visibleChatIds.has(chat.id)) continue;
        childContainer.appendChild(
          this.renderChatRow(chat, depth + 1, chat.id === activeChatId, selectedChats.has(chat.id), msg)
        );
      }

      if (childContainer.childElementCount > 0) {
        branch.appendChild(childContainer);
      }
    }

    return branch;
  }

  private renderChatRow(
    chat: CategorizedChat,
    depth: number,
    isActive: boolean,
    isSelected: boolean,
    msg: Messages
  ): HTMLElement {
    const effectiveDepth = Math.min(depth, MAX_VISUAL_INDENT_DEPTH);
    const row = document.createElement('div');
    row.className = `gfe-row gfe-chat-row ${isActive ? 'gfe-chat-active' : ''} ${isSelected ? 'gfe-selected' : ''}`;
    row.setAttribute('role', 'treeitem');
    row.dataset.gfeChatRow = '1';
    row.dataset.gfeChatId = chat.id;
    row.dataset.gfeFolderId = chat.folderId;
    row.dataset.gfeChatTitle = chat.title;
    row.dataset.gfeChatOrder = String(chat.order);
    row.style.setProperty('--gfe-depth', String(effectiveDepth));

    const leading = document.createElement('span');
    leading.className = 'gfe-chat-leading';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'gfe-chat-icon';
    iconWrap.appendChild(createSvgIcon('chat', 14));

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'gfe-select-check gfe-no-drag';
    checkBtn.setAttribute('role', 'checkbox');
    checkBtn.setAttribute('aria-checked', String(isSelected));
    checkBtn.setAttribute('aria-label', isSelected ? msg.deselectChat : msg.selectChat);
    checkBtn.title = isSelected ? msg.deselectChat : msg.selectChat;
    checkBtn.appendChild(createSvgIcon(isSelected ? 'checkbox-checked' : 'checkbox-unchecked', 16));
    checkBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handlers.onToggleChatSelection(chat.id, chat.title, {
        shiftKey: e.shiftKey,
        enterSelectMode: true
      });
    });

    leading.append(iconWrap, checkBtn);

    const titleEl = document.createElement('span');
    titleEl.className = 'gfe-row-label';
    titleEl.textContent = chat.title || msg.untitledChat;
    titleEl.title = chat.title || msg.untitledChat;

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'gfe-chat-actions gfe-no-drag';

    const moveBtn = document.createElement('button');
    moveBtn.type = 'button';
    moveBtn.className = 'gfe-row-action';
    moveBtn.title = msg.moveToFolder;
    moveBtn.setAttribute('aria-label', msg.moveToFolder);
    moveBtn.appendChild(createSvgIcon('folder-move', 14));
    moveBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.openMoveToFolderPopover(chat.id, chat.title, moveBtn);
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'gfe-row-action';
    removeBtn.title = msg.removeFromFolder;
    removeBtn.setAttribute('aria-label', msg.removeFromFolder);
    removeBtn.appendChild(createSvgIcon('folder-minus', 14));
    removeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handlers.onRemoveChat(chat.id);
      this.showToast(msg.toastRemovedFromFolder);
    });

    actionsWrap.append(moveBtn, removeBtn);

    row.addEventListener('click', (e) => {
      if ((e.target as Element).closest('.gfe-no-drag')) return;
      if (this.handlers.getSelectMode() || e.ctrlKey || e.metaKey || e.shiftKey) {
        e.preventDefault();
        this.handlers.onToggleChatSelection(chat.id, chat.title, {
          shiftKey: e.shiftKey,
          enterSelectMode: true
        });
        return;
      }
      this.handlers.onOpenChat(chat.id);
    });

    row.append(leading, titleEl, actionsWrap);
    return row;
  }

  private renderBulkBar(): void {
    const selectMode = this.handlers.getSelectMode();
    const selectedChats = this.handlers.getSelectedChats();

    if (!selectMode && selectedChats.size === 0) {
      this.lastBulkBarKey = '';
      if (this.bulkBarEl && this.bulkBarExitTimer === null) {
        const el = this.bulkBarEl;
        el.classList.add('gfe-leaving');
        this.bulkBarExitTimer = window.setTimeout(() => {
          this.bulkBarExitTimer = null;
          el.remove();
          if (this.bulkBarEl === el) this.bulkBarEl = null;
        }, 130);
      }
      return;
    }

    if (this.bulkBarExitTimer !== null) {
      window.clearTimeout(this.bulkBarExitTimer);
      this.bulkBarExitTimer = null;
    }

    const state = this.handlers.getState();
    const locale = this.handlers.getLocale();
    const msg = getMessages(locale);
    const visibleChats = this.handlers.getVisibleChatOrder();
    const selectedCount = selectedChats.size;

    let visibleSelectedCount = 0;
    for (const v of visibleChats) {
      if (selectedChats.has(v.chatId)) visibleSelectedCount++;
    }
    const allVisibleSelected = visibleChats.length > 0 && visibleSelectedCount === visibleChats.length;
    const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected;

    let categorizedSelectedCount = 0;
    for (const chatId of selectedChats.keys()) {
      if (state.chats[chatId]) categorizedSelectedCount++;
    }

    const bulkBarKey = `${selectMode ? 1 : 0}|${selectedCount}|${visibleSelectedCount}|${allVisibleSelected ? 1 : 0}|${categorizedSelectedCount}|${locale}|${[...selectedChats.keys()].join(',')}`;
    if (this.bulkBarEl?.isConnected && !this.bulkBarEl.classList.contains('gfe-leaving') && this.lastBulkBarKey === bulkBarKey) {
      return;
    }
    this.lastBulkBarKey = bulkBarKey;

    const barContent = document.createDocumentFragment();

    const selectAllBtn = document.createElement('button');
    selectAllBtn.type = 'button';
    selectAllBtn.className = 'gfe-bulk-select-all';
    selectAllBtn.title = allVisibleSelected ? msg.deselectAll : msg.selectAllVisible;
    const checkIconName: IconName = allVisibleSelected
      ? 'checkbox-checked'
      : someVisibleSelected
        ? 'checkbox-indeterminate'
        : 'checkbox-unchecked';
    const checkSvg = createSvgIcon(checkIconName, 16);
    if (allVisibleSelected || someVisibleSelected) {
      checkSvg.style.color = 'var(--gfe-primary)';
    }
    const countSpan = document.createElement('span');
    countSpan.className = 'gfe-bulk-count';
    countSpan.textContent = selectedCount > 0 ? msg.selectedCount(selectedCount) : msg.selectChatsHint;
    selectAllBtn.append(checkSvg, countSpan);
    selectAllBtn.addEventListener('click', () => {
      if (allVisibleSelected) {
        this.handlers.onClearSelection();
      } else {
        this.handlers.onSelectAllVisible();
      }
    });

    const div1 = document.createElement('span');
    div1.className = 'gfe-bulk-divider';

    const selectedItems: ChatRef[] = [...selectedChats.entries()].map(([chatId, title]) => ({
      chatId,
      title
    }));

    const moveBtn = document.createElement('button');
    moveBtn.type = 'button';
    moveBtn.className = 'gfe-bulk-btn gfe-bulk-btn-primary';
    moveBtn.disabled = selectedCount === 0;
    moveBtn.append(createSvgIcon('folder-move', 14), document.createTextNode(msg.bulkMove));
    moveBtn.addEventListener('click', () => {
      if (selectedItems.length === 0) return;
      this.openMovePickerForItems(selectedItems, moveBtn.getBoundingClientRect(), 'above');
    });

    barContent.append(selectAllBtn, div1, moveBtn);

    if (categorizedSelectedCount > 0) {
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'gfe-bulk-btn';
      removeBtn.append(createSvgIcon('folder-minus', 14), document.createTextNode(msg.bulkRemove));
      removeBtn.addEventListener('click', () => {
        const snapshot = this.handlers.onRemoveChatsBatch(selectedItems.map((i) => i.chatId));
        this.handlers.onClearSelection();
        this.showToast(msg.toastBulkRemoved(categorizedSelectedCount), () => {
          this.handlers.onRestoreSnapshot(snapshot);
        });
      });
      barContent.appendChild(removeBtn);
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'gfe-bulk-btn gfe-bulk-btn-danger';
    deleteBtn.disabled = selectedCount === 0;
    deleteBtn.append(createSvgIcon('trash', 14), document.createTextNode(msg.bulkDelete));
    deleteBtn.addEventListener('click', () => {
      if (selectedItems.length === 0) return;
      this.openDeleteChatsConfirmModal(selectedItems);
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'gfe-icon-btn gfe-bulk-close';
    closeBtn.title = msg.selectModeExit;
    closeBtn.setAttribute('aria-label', msg.selectModeExit);
    closeBtn.appendChild(createSvgIcon('close', 14));
    closeBtn.addEventListener('click', () => this.handlers.onToggleSelectMode(false));

    barContent.append(deleteBtn, closeBtn);

    if (this.bulkBarEl?.isConnected) {
      this.bulkBarEl.classList.remove('gfe-leaving');
      this.bulkBarEl.replaceChildren(barContent);
    } else {
      const bar = document.createElement('div');
      bar.className = 'gfe-bulk-bar';
      bar.setAttribute('role', 'toolbar');
      bar.appendChild(barContent);
      this.portalEl.appendChild(bar);
      this.bulkBarEl = bar;
    }
  }

  openMoveToFolderPopover(chatId: string, chatTitle: string, anchorEl: HTMLElement): void {
    this.openMovePickerForItems([{ chatId, title: chatTitle }], anchorEl.getBoundingClientRect());
  }

  private openMovePickerForItems(
    items: ReadonlyArray<ChatRef>,
    anchorRect: AnchorRect,
    placement: 'side' | 'above' = 'side'
  ): void {
    if (items.length === 0) return;
    this.closePopover();
    const state = this.handlers.getState();
    const msg = getMessages(this.handlers.getLocale());
    const isSingle = items.length === 1;
    const currentFolderId = isSingle ? state.chats[items[0].chatId]?.folderId ?? null : null;
    const anyCategorized = items.some((i) => Boolean(state.chats[i.chatId]));

    const popover = document.createElement('div');
    popover.className = 'gfe-popover gfe-picker-popover';
    popover.setAttribute('role', 'dialog');

    const header = document.createElement('div');
    header.className = 'gfe-popover-header';
    header.textContent = isSingle ? msg.moveToFolder : msg.bulkMoveCount(items.length);

    const searchWrap = document.createElement('div');
    searchWrap.className = 'gfe-popover-search';
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'gfe-popover-input';
    searchInput.placeholder = msg.searchPlaceholder;
    searchWrap.appendChild(searchInput);

    const listEl = document.createElement('div');
    listEl.className = 'gfe-popover-list';

    const assignToFolder = (folder: Folder) => {
      this.closePopover();
      if (isSingle) {
        this.handlers.onAssignChat(items[0].chatId, items[0].title, folder.id);
        this.showToast(msg.toastMovedToFolder(folder.name));
      } else {
        const snapshot = this.handlers.onAssignChatsBatch(items, folder.id);
        this.handlers.onClearSelection();
        this.showToast(msg.toastBulkMoved(items.length, folder.name), () => {
          this.handlers.onRestoreSnapshot(snapshot);
        });
      }
    };

    const renderList = (query: string) => {
      listEl.replaceChildren();
      const q = query.trim().toLocaleLowerCase('tr');
      const flatFolders = this.flattenFolders(state);
      const filtered = q
        ? flatFolders.filter(({ folder }) => folder.name.toLocaleLowerCase('tr').includes(q))
        : flatFolders;

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'gfe-popover-empty';
        empty.textContent = state.folders.length === 0 ? msg.noFoldersYet : msg.noSearchResults;
        listEl.appendChild(empty);
      } else {
        for (const { folder, depth } of filtered) {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = `gfe-popover-item ${folder.id === currentFolderId ? 'gfe-is-current' : ''}`;
          item.style.paddingLeft = `${10 + Math.min(depth, 4) * 14}px`;

          const icon = createSvgIcon('folder', 14);
          icon.style.color =
            folder.color === 'default' ? 'var(--gfe-text-muted)' : (COLOR_HEX.get(folder.color) ?? 'var(--gfe-text-muted)');
          const label = document.createElement('span');
          label.className = 'gfe-popover-item-label';
          label.textContent = folder.name;
          item.append(icon, label);

          if (folder.id === currentFolderId) {
            item.appendChild(createSvgIcon('check', 14, 'gfe-popover-check'));
          }

          item.addEventListener('click', () => assignToFolder(folder));
          listEl.appendChild(item);
        }
      }
    };

    renderList('');
    searchInput.addEventListener('input', () => renderList(searchInput.value));

    const footer = document.createElement('div');
    footer.className = 'gfe-popover-footer';

    if (anyCategorized) {
      const removeItem = document.createElement('button');
      removeItem.type = 'button';
      removeItem.className = 'gfe-popover-item gfe-danger-text';
      removeItem.appendChild(createSvgIcon('folder-minus', 14));
      const lbl = document.createElement('span');
      lbl.className = 'gfe-popover-item-label';
      lbl.textContent = isSingle ? msg.removeFromFolder : msg.bulkRemove;
      removeItem.appendChild(lbl);
      removeItem.addEventListener('click', () => {
        this.closePopover();
        if (isSingle) {
          this.handlers.onRemoveChat(items[0].chatId);
          this.showToast(msg.toastRemovedFromFolder);
        } else {
          const snapshot = this.handlers.onRemoveChatsBatch(items.map((i) => i.chatId));
          this.handlers.onClearSelection();
          this.showToast(msg.toastBulkRemoved(items.length), () => {
            this.handlers.onRestoreSnapshot(snapshot);
          });
        }
      });
      footer.appendChild(removeItem);
    }

    const createAndMoveBtn = document.createElement('button');
    createAndMoveBtn.type = 'button';
    createAndMoveBtn.className = 'gfe-popover-item gfe-accent-text';
    createAndMoveBtn.appendChild(createSvgIcon('folder-plus', 14));
    const createLbl = document.createElement('span');
    createLbl.className = 'gfe-popover-item-label';
    createLbl.textContent = msg.newFolderAndMove;
    createAndMoveBtn.appendChild(createLbl);
    createAndMoveBtn.addEventListener('click', () => {
      this.closePopover();
      this.openCreateFolderModal(null, (created) => assignToFolder(created));
    });
    footer.appendChild(createAndMoveBtn);

    popover.append(header, searchWrap, listEl, footer);
    this.mountPopoverAtRect(popover, anchorRect, placement);
    window.setTimeout(() => searchInput.focus(), 10);
  }

  openChatContextMenu(chatId: string, chatTitle: string, clientX: number, clientY: number): void {
    this.closePopover();
    const state = this.handlers.getState();
    const msg = getMessages(this.handlers.getLocale());
    const selectedChats = this.handlers.getSelectedChats();

    const menu = document.createElement('div');
    menu.className = 'gfe-popover gfe-context-menu';
    menu.setAttribute('role', 'menu');

    const addItem = (iconName: IconName, text: string, onClick: () => void, extraClass?: string) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gfe-popover-item ${extraClass ?? ''}`;
      btn.setAttribute('role', 'menuitem');
      btn.appendChild(createSvgIcon(iconName, 14));
      const span = document.createElement('span');
      span.className = 'gfe-popover-item-label';
      span.textContent = text;
      btn.appendChild(span);
      btn.addEventListener('click', () => {
        this.closePopover();
        onClick();
      });
      menu.appendChild(btn);
    };

    const addSep = () => {
      const sep = document.createElement('div');
      sep.className = 'gfe-popover-sep';
      menu.appendChild(sep);
    };

    const anchorAtCursor: AnchorRect = {
      left: clientX,
      right: clientX,
      top: clientY,
      bottom: clientY
    };

    if (selectedChats.size >= 2 && selectedChats.has(chatId)) {
      const items: ChatRef[] = [...selectedChats.entries()].map(([id, title]) => ({
        chatId: id,
        title
      }));
      const categorizedCount = items.filter((i) => Boolean(state.chats[i.chatId])).length;

      addItem('folder-move', msg.bulkMoveCount(items.length), () => {
        this.openMovePickerForItems(items, anchorAtCursor);
      });

      if (categorizedCount > 0) {
        addItem('folder-minus', msg.bulkRemoveCount(categorizedCount), () => {
          const snapshot = this.handlers.onRemoveChatsBatch(items.map((i) => i.chatId));
          this.handlers.onClearSelection();
          this.showToast(msg.toastBulkRemoved(categorizedCount), () => {
            this.handlers.onRestoreSnapshot(snapshot);
          });
        });
      }

      addItem(
        'trash',
        msg.bulkDeleteCount(items.length),
        () => {
          this.openDeleteChatsConfirmModal(items);
        },
        'gfe-danger-text'
      );

      addSep();

      addItem('close', msg.clearSelection, () => {
        this.handlers.onClearSelection();
      });

      this.mountPopoverAtPoint(menu, clientX, clientY);
      return;
    }

    const isCategorized = Boolean(state.chats[chatId]);
    const isSelected = selectedChats.has(chatId);

    addItem('external-link', msg.openInNewTab, () => {
      this.handlers.onOpenChatNewTab(chatId);
    });

    addItem('folder-move', msg.moveToFolder, () => {
      this.openMovePickerForItems([{ chatId, title: chatTitle }], anchorAtCursor);
    });

    if (isCategorized) {
      addItem('folder-minus', msg.removeFromFolder, () => {
        this.handlers.onRemoveChat(chatId);
        this.showToast(msg.toastRemovedFromFolder);
      });
    }

    addItem('check-square', isSelected ? msg.deselectChat : msg.selectChat, () => {
      this.handlers.onToggleChatSelection(chatId, chatTitle, { enterSelectMode: true });
    });

    addSep();

    addItem(
      'trash',
      msg.deleteFromGemini,
      () => {
        this.openDeleteChatsConfirmModal([{ chatId, title: chatTitle }]);
      },
      'gfe-danger-text'
    );

    this.mountPopoverAtPoint(menu, clientX, clientY);
  }

  openFolderContextMenu(folderId: string, clientX: number, clientY: number): void {
    this.openFolderMenuAtRect(folderId, {
      left: clientX,
      right: clientX,
      top: clientY,
      bottom: clientY
    });
  }

  private openFolderMenu(folderId: string, anchorEl: HTMLElement): void {
    this.openFolderMenuAtRect(folderId, anchorEl.getBoundingClientRect());
  }

  private openFolderMenuAtRect(folderId: string, anchorRect: AnchorRect): void {
    this.closePopover();
    const state = this.handlers.getState();
    const folder = getFolderById(state, folderId);
    if (!folder) return;
    const msg = getMessages(this.handlers.getLocale());

    const menu = document.createElement('div');
    menu.className = 'gfe-popover gfe-menu-popover';
    menu.setAttribute('role', 'menu');

    const addMenuItem = (
      iconName: IconName,
      labelText: string,
      onClick: () => void,
      extraClass?: string
    ) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gfe-popover-item ${extraClass ?? ''}`;
      btn.setAttribute('role', 'menuitem');
      btn.appendChild(createSvgIcon(iconName, 14));
      const span = document.createElement('span');
      span.className = 'gfe-popover-item-label';
      span.textContent = labelText;
      btn.appendChild(span);
      btn.addEventListener('click', () => {
        this.closePopover();
        onClick();
      });
      menu.appendChild(btn);
    };

    addMenuItem('folder-plus', msg.newSubfolder, () => {
      this.openCreateFolderModal(folder.id);
    });

    addMenuItem('edit', msg.renameFolder, () => {
      this.openRenameFolderModal(folder);
    });

    // Color swatch picker row
    const colorSection = document.createElement('div');
    colorSection.className = 'gfe-color-section';
    const colorTitle = document.createElement('div');
    colorTitle.className = 'gfe-color-title';
    colorTitle.textContent = msg.folderColor;
    const swatchGrid = document.createElement('div');
    swatchGrid.className = 'gfe-swatch-grid';

    for (const c of FOLDER_COLORS) {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = `gfe-swatch ${folder.color === c.id ? 'gfe-swatch-selected' : ''}`;
      swatch.style.backgroundColor = c.hex;
      swatch.title = msg.colorNames[c.id] ?? c.id;
      swatch.setAttribute('aria-label', msg.colorNames[c.id] ?? c.id);
      swatch.addEventListener('click', () => {
        this.closePopover();
        this.handlers.onSetFolderColor(folder.id, c.id);
      });
      swatchGrid.appendChild(swatch);
    }

    colorSection.append(colorTitle, swatchGrid);
    menu.appendChild(colorSection);

    const sep = document.createElement('div');
    sep.className = 'gfe-popover-sep';
    menu.appendChild(sep);

    addMenuItem(
      'trash',
      msg.deleteFolder,
      () => {
        this.openDeleteConfirmModal(folder);
      },
      'gfe-danger-text'
    );

    this.mountPopoverAtRect(menu, anchorRect);
  }

  private openCreateFolderModal(
    parentId: string | null,
    onCreated?: (folder: Folder) => void
  ): void {
    const msg = getMessages(this.handlers.getLocale());
    let selectedColor: FolderColorId = 'blue';

    const { backdrop, modal, close } = this.createModalShell(
      parentId ? msg.createSubfolderModalTitle : msg.createFolderModalTitle
    );

    const form = document.createElement('form');
    form.className = 'gfe-modal-form';

    const label = document.createElement('label');
    label.className = 'gfe-modal-label';
    label.textContent = msg.folderNameLabel;

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'gfe-modal-input';
    input.placeholder = msg.folderNamePlaceholder;
    input.maxLength = 60;
    input.required = true;

    const colorLabel = document.createElement('div');
    colorLabel.className = 'gfe-modal-label';
    colorLabel.textContent = msg.colorLabel;

    const swatches = document.createElement('div');
    swatches.className = 'gfe-swatch-grid gfe-swatch-grid-modal';
    for (const c of FOLDER_COLORS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gfe-swatch ${c.id === selectedColor ? 'gfe-swatch-selected' : ''}`;
      btn.style.backgroundColor = c.hex;
      btn.title = msg.colorNames[c.id] ?? c.id;
      btn.addEventListener('click', () => {
        selectedColor = c.id;
        swatches.querySelectorAll('.gfe-swatch').forEach((s) => s.classList.remove('gfe-swatch-selected'));
        btn.classList.add('gfe-swatch-selected');
      });
      swatches.appendChild(btn);
    }

    const footer = document.createElement('div');
    footer.className = 'gfe-modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'gfe-btn gfe-btn-secondary';
    cancelBtn.textContent = msg.cancel;
    cancelBtn.addEventListener('click', close);

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'gfe-btn gfe-btn-primary';
    submitBtn.textContent = msg.create;

    footer.append(cancelBtn, submitBtn);
    form.append(label, input, colorLabel, swatches, footer);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) return;
      close();
      const created = this.handlers.onCreateFolder(name, parentId, selectedColor);
      onCreated?.(created);
    });

    modal.appendChild(form);
    this.mountModal(backdrop, () => input.focus());
  }

  private openRenameFolderModal(folder: Folder): void {
    const msg = getMessages(this.handlers.getLocale());
    const { backdrop, modal, close } = this.createModalShell(msg.renameFolderModalTitle);

    const form = document.createElement('form');
    form.className = 'gfe-modal-form';

    const label = document.createElement('label');
    label.className = 'gfe-modal-label';
    label.textContent = msg.folderNameLabel;

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'gfe-modal-input';
    input.value = folder.name;
    input.maxLength = 60;
    input.required = true;

    const footer = document.createElement('div');
    footer.className = 'gfe-modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'gfe-btn gfe-btn-secondary';
    cancelBtn.textContent = msg.cancel;
    cancelBtn.addEventListener('click', close);

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'gfe-btn gfe-btn-primary';
    submitBtn.textContent = msg.save;

    footer.append(cancelBtn, submitBtn);
    form.append(label, input, footer);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nextName = input.value.trim();
      if (!nextName) return;
      close();
      this.handlers.onRenameFolder(folder.id, nextName);
    });

    modal.appendChild(form);
    this.mountModal(backdrop, () => {
      input.focus();
      input.select();
    });
  }

  private openDeleteConfirmModal(folder: Folder): void {
    const msg = getMessages(this.handlers.getLocale());
    const state = this.handlers.getState();
    const preview = deleteFolderCascade(state, folder.id);
    const subfolderCount = Math.max(0, preview.removedFolderIds.length - 1);
    const chatCount = preview.uncategorizedChatIds.length;

    const { backdrop, modal, close } = this.createModalShell(msg.deleteConfirmTitle);

    const body = document.createElement('p');
    body.className = 'gfe-modal-text';
    body.textContent = msg.deleteConfirmBody(folder.name, subfolderCount, chatCount);

    const reassure = document.createElement('p');
    reassure.className = 'gfe-modal-subtext';
    reassure.textContent = msg.deleteConfirmReassure;

    const footer = document.createElement('div');
    footer.className = 'gfe-modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'gfe-btn gfe-btn-secondary';
    cancelBtn.textContent = msg.cancel;
    cancelBtn.addEventListener('click', close);

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'gfe-btn gfe-btn-danger';
    confirmBtn.textContent = msg.deleteConfirmAction;
    confirmBtn.addEventListener('click', () => {
      close();
      const { stateBefore, folderName } = this.handlers.onDeleteFolder(folder.id);
      this.showToast(msg.toastFolderDeleted(folderName), () => {
        this.handlers.onRestoreSnapshot(stateBefore);
      });
    });

    footer.append(cancelBtn, confirmBtn);
    modal.append(body, reassure, footer);
    this.mountModal(backdrop, () => confirmBtn.focus());
  }

  private openDeleteChatsConfirmModal(chats: ReadonlyArray<ChatRef>): void {
    const msg = getMessages(this.handlers.getLocale());
    const notLoadedCount = chats.filter((c) => !isChatLoadedInNativeDom(c.chatId)).length;

    const { backdrop, modal, close } = this.createModalShell(msg.deleteChatsConfirmTitle);

    const body = document.createElement('p');
    body.className = 'gfe-modal-text';
    body.textContent =
      chats.length === 1
        ? msg.deleteSingleChatBody(chats[0].title || msg.untitledChat)
        : msg.deleteBulkChatsBody(chats.length);

    const warn = document.createElement('p');
    warn.className = 'gfe-modal-subtext';
    warn.textContent = msg.deleteChatsWarning;

    modal.append(body, warn);

    if (notLoadedCount > 0) {
      const note = document.createElement('p');
      note.className = 'gfe-modal-note';
      note.textContent = msg.deleteChatsNotLoadedNote(notLoadedCount);
      modal.appendChild(note);
    }

    const footer = document.createElement('div');
    footer.className = 'gfe-modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'gfe-btn gfe-btn-secondary';
    cancelBtn.textContent = msg.cancel;
    cancelBtn.addEventListener('click', close);

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'gfe-btn gfe-btn-danger';
    confirmBtn.textContent = msg.deleteChatsConfirmAction;
    confirmBtn.addEventListener('click', () => {
      close();
      void this.runDeleteWithProgress(chats);
    });

    footer.append(cancelBtn, confirmBtn);
    modal.appendChild(footer);
    this.mountModal(backdrop, () => cancelBtn.focus());
  }

  private async runDeleteWithProgress(chats: ReadonlyArray<ChatRef>): Promise<void> {
    const msg = getMessages(this.handlers.getLocale());
    const ac = new AbortController();
    const { backdrop, modal, close } = this.createModalShell(msg.deletingProgressTitle, false);

    const status = document.createElement('p');
    status.className = 'gfe-modal-subtext';
    status.textContent = msg.deletingProgressStatus(0, chats.length);

    const track = document.createElement('div');
    track.className = 'gfe-progress-track';
    const fill = document.createElement('div');
    fill.className = 'gfe-progress-fill';
    track.appendChild(fill);

    const footer = document.createElement('div');
    footer.className = 'gfe-modal-footer';
    const stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'gfe-btn gfe-btn-secondary';
    stopBtn.textContent = msg.stopDeleting;
    stopBtn.addEventListener('click', () => {
      ac.abort();
      stopBtn.disabled = true;
    });
    footer.appendChild(stopBtn);

    modal.append(status, track, footer);
    this.mountModal(backdrop, () => stopBtn.focus(), () => ac.abort());

    const result = await this.handlers.onDeleteChatsFromGemini(
      chats,
      (done, total) => {
        status.textContent = msg.deletingProgressStatus(done, total);
        const ratio = Math.max(0, Math.min(1, done / Math.max(1, total)));
        fill.style.transform = `scaleX(${ratio})`;
      },
      ac.signal
    );

    close();

    if (result.selectorError && result.deleted === 0) {
      this.showToast(msg.toastDeleteSelectorError);
    } else if (result.deleted > 0 || result.skipped > 0) {
      this.showToast(msg.toastChatsDeleted(result.deleted, result.skipped));
    }
  }

  private showToast(text: string, onUndo?: () => void): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastEl?.remove();

    const msg = getMessages(this.handlers.getLocale());
    const toast = document.createElement('div');
    toast.className = 'gfe-toast';
    toast.setAttribute('role', 'status');

    const span = document.createElement('span');
    span.textContent = text;
    toast.appendChild(span);

    if (onUndo) {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'gfe-toast-undo';
      undoBtn.textContent = msg.undo;
      undoBtn.addEventListener('click', () => {
        onUndo();
        toast.remove();
        this.toastEl = null;
      });
      toast.appendChild(undoBtn);
    }

    this.portalEl.appendChild(toast);
    this.toastEl = toast;

    requestAnimationFrame(() => toast.classList.add('gfe-visible'));
    this.toastTimer = window.setTimeout(() => {
      toast.classList.remove('gfe-visible');
      window.setTimeout(() => {
        toast.remove();
        if (this.toastEl === toast) this.toastEl = null;
      }, 180);
    }, 3600);
  }

  private mountPopoverAtRect(
    popover: HTMLElement,
    anchorRect: AnchorRect,
    placement: 'side' | 'above' = 'side'
  ): void {
    this.portalEl.appendChild(popover);

    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (placement === 'above') {
      let left = anchorRect.left + (anchorRect.right - anchorRect.left) / 2 - width / 2;
      left = Math.max(10, Math.min(vw - width - 10, left));

      let top = anchorRect.top - height - 8;
      let originY = 'bottom';
      if (top < 10) {
        top = Math.min(vh - height - 10, anchorRect.bottom + 8);
        originY = 'top';
      }

      this.finalizePopoverMount(popover, left, top, `${originY} center`);
      return;
    }

    let left = anchorRect.right + 6;
    let originX = 'left';
    if (left + width > vw - 10) {
      left = Math.max(10, anchorRect.left - width - 6);
      originX = 'right';
    }

    let top = anchorRect.top;
    let originY = 'top';
    if (top + height > vh - 10) {
      top = Math.max(10, vh - height - 10);
      originY = 'bottom';
    }

    this.finalizePopoverMount(popover, left, top, `${originY} ${originX}`);
  }

  private mountPopoverAtPoint(popover: HTMLElement, clientX: number, clientY: number): void {
    this.portalEl.appendChild(popover);

    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = clientX + 2;
    let originX = 'left';
    if (left + width > vw - 8) {
      left = Math.max(8, clientX - width - 2);
      originX = 'right';
    }

    let top = clientY + 2;
    let originY = 'top';
    if (top + height > vh - 8) {
      top = Math.max(8, clientY - height - 2);
      originY = 'bottom';
    }

    this.finalizePopoverMount(popover, left, top, `${originY} ${originX}`);
  }

  private finalizePopoverMount(
    popover: HTMLElement,
    left: number,
    top: number,
    transformOrigin: string
  ): void {
    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
    popover.style.setProperty('--gfe-transform-origin', transformOrigin);

    requestAnimationFrame(() => popover.classList.add('gfe-visible'));

    const onOutsideDown = (e: PointerEvent) => {
      if (!popover.contains(e.target as Node)) {
        this.closePopover();
      }
    };
    const isMenu = popover.getAttribute('role') === 'menu';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.closePopover();
        return;
      }
      if (!isMenu) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        const items = [...popover.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')];
        if (items.length === 0) return;
        e.preventDefault();
        e.stopPropagation();
        const curIdx = items.indexOf(document.activeElement as HTMLButtonElement);
        let nextIdx = 0;
        if (e.key === 'ArrowDown') {
          nextIdx = curIdx === -1 ? 0 : (curIdx + 1) % items.length;
        } else if (e.key === 'ArrowUp') {
          nextIdx = curIdx <= 0 ? items.length - 1 : curIdx - 1;
        } else if (e.key === 'End') {
          nextIdx = items.length - 1;
        }
        items[nextIdx]?.focus();
      }
    };
    const onScrollOrResize = (e: Event) => {
      if (e.target instanceof Node && popover.contains(e.target)) return;
      this.closePopover();
    };
    const onWindowBlur = () => this.closePopover();

    let closed = false;
    const timerId = window.setTimeout(() => {
      if (closed) return;
      document.addEventListener('pointerdown', onOutsideDown, true);
      document.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('scroll', onScrollOrResize, true);
      window.addEventListener('resize', onScrollOrResize);
      window.addEventListener('blur', onWindowBlur);
    }, 0);

    this.activePopoverCleanup = (immediate = false) => {
      closed = true;
      window.clearTimeout(timerId);
      document.removeEventListener('pointerdown', onOutsideDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('blur', onWindowBlur);
      if (immediate) {
        popover.remove();
        return;
      }
      popover.classList.remove('gfe-visible');
      popover.classList.add('gfe-leaving');
      window.setTimeout(() => popover.remove(), 110);
    };
  }

  private closePopover(immediate = false): void {
    this.activePopoverCleanup?.(immediate);
    this.activePopoverCleanup = null;
  }

  private createModalShell(
    titleText: string,
    dismissible = true
  ): {
    backdrop: HTMLElement;
    modal: HTMLElement;
    close: () => void;
  } {
    this.closeModal(true);
    const backdrop = document.createElement('div');
    backdrop.className = 'gfe-modal-backdrop';

    const modal = document.createElement('div');
    modal.className = 'gfe-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    const title = document.createElement('h2');
    title.className = 'gfe-modal-title';
    title.textContent = titleText;
    modal.appendChild(title);
    backdrop.appendChild(modal);

    const close = () => this.closeModal();
    if (dismissible) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) close();
      });
    }

    return { backdrop, modal, close };
  }

  private mountModal(backdrop: HTMLElement, onReady?: () => void, onEscapeCancel?: () => void): void {
    this.portalEl.appendChild(backdrop);
    requestAnimationFrame(() => {
      backdrop.classList.add('gfe-visible');
      onReady?.();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (onEscapeCancel) {
          onEscapeCancel();
        } else {
          this.closeModal();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown, true);

    this.activeModalCleanup = (immediate = false) => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (immediate) {
        backdrop.remove();
        return;
      }
      backdrop.classList.remove('gfe-visible');
      backdrop.classList.add('gfe-leaving');
      window.setTimeout(() => backdrop.remove(), 130);
    };
  }

  private closeModal(immediate = false): void {
    this.activeModalCleanup?.(immediate);
    this.activeModalCleanup = null;
  }

  private flattenFolders(state: AccountState): Array<{ folder: Folder; depth: number }> {
    const out: Array<{ folder: Folder; depth: number }> = [];
    const seen = new Set<string>();

    const walk = (parentId: string | null, depth: number) => {
      for (const f of getChildFolders(state, parentId)) {
        if (seen.has(f.id)) continue;
        seen.add(f.id);
        out.push({ folder: f, depth });
        walk(f.id, depth + 1);
      }
    };

    walk(null, 0);
    for (const f of state.folders) {
      if (!seen.has(f.id) && !getDescendantFolderIds(state, f.id).has(f.id)) {
        out.push({ folder: f, depth: 0 });
      }
    }
    return out;
  }

  private makeIconBtn(
    icon: IconName,
    label: string,
    onClick: () => void,
    size = 16
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gfe-icon-btn gfe-no-drag';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.appendChild(createSvgIcon(icon, size));
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    });
    return btn;
  }
}
