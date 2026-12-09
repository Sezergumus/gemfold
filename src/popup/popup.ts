import { createSvgIcon, type IconName } from '../shared/icons';
import { LOCALE_ENDONYMS, getMessages, resolveLocale } from '../shared/i18n';
import {
  AccountStore,
  SYNC_QUOTA_BYTES,
  createExportPayload,
  parseImportPayload
} from '../shared/storage';
import {
  createEmptyState,
  exportStateToMarkdown,
  getChildFolders,
  getFolderById,
  mergeAccountStates,
  setAllFoldersCollapsed
} from '../shared/tree';
import {
  FOLDER_COLORS,
  type AccountIdentity,
  type AccountState,
  type ActiveChatInfo,
  type LanguagePreference,
  type RuntimeMessage,
  type StatusResponse,
  type StorageMode
} from '../shared/types';
import { buildChatUrl } from '../shared/url';

const store = new AccountStore();
const COLOR_HEX = new Map<string, string>(FOLDER_COLORS.map((c) => [c.id, c.hex]));

interface PopupContext {
  tabId: number | null;
  tabUrl: string;
  tabLang: string | null;
  connected: boolean;
  identity: AccountIdentity;
  state: AccountState;
  storageMode: StorageMode;
  syncBytesInUse: number;
  activeChat: ActiveChatInfo | null;
}

interface DropdownOption {
  value: string;
  label: string;
  dotColor?: string;
  indent?: number;
}

let ctx: PopupContext | null = null;
let importMode: 'merge' | 'replace' = 'merge';
let quickQuery = '';
let snackbarTimer: number | null = null;
let activeMenuCleanup: (() => void) | null = null;

const titleText = document.getElementById('title-text')!;
const statsText = document.getElementById('stats-text')!;
const connDot = document.getElementById('conn-dot')!;
const openGeminiBtn = document.getElementById('open-gemini-btn') as HTMLButtonElement;
const tabQuick = document.getElementById('tab-quick') as HTMLButtonElement;
const tabSettings = document.getElementById('tab-settings') as HTMLButtonElement;
const panelQuick = document.getElementById('panel-quick')!;
const panelSettings = document.getElementById('panel-settings')!;

const activeChatCard = document.getElementById('active-chat-card')!;
const activeChatIconSlot = document.getElementById('active-chat-icon-slot')!;
const activeChatLabel = document.getElementById('active-chat-label')!;
const activeChatTitle = document.getElementById('active-chat-title')!;
const activeChatFolderBtn = document.getElementById('active-chat-folder-btn') as HTMLButtonElement;
const activeChatFolderDot = document.getElementById('active-chat-folder-dot')!;
const activeChatFolderLabel = document.getElementById('active-chat-folder-label')!;
const activeChatFolderChevron = document.getElementById('active-chat-folder-chevron')!;

const noActiveChatCard = document.getElementById('no-active-chat-card')!;
const noActiveChatIcon = document.getElementById('no-active-chat-icon')!;
const noActiveChatText = document.getElementById('no-active-chat-text')!;

const searchIconSlot = document.getElementById('search-icon-slot')!;
const quickSearchInput = document.getElementById('quick-search') as HTMLInputElement;
const quickSearchClear = document.getElementById('quick-search-clear') as HTMLButtonElement;
const expandAllBtn = document.getElementById('expand-all-btn') as HTMLButtonElement;
const collapseAllBtn = document.getElementById('collapse-all-btn') as HTMLButtonElement;
const quickResults = document.getElementById('quick-results')!;

const hideIconSlot = document.getElementById('hide-icon-slot')!;
const hideTitle = document.getElementById('hide-title')!;
const hideDesc = document.getElementById('hide-desc')!;
const hideToggle = document.getElementById('hide-toggle') as HTMLInputElement;

const accountAvatar = document.getElementById('account-avatar')!;
const accountValue = document.getElementById('account-value')!;
const connDesc = document.getElementById('conn-desc')!;
const connBadge = document.getElementById('conn-badge')!;

const langIconSlot = document.getElementById('lang-icon-slot')!;
const langTitle = document.getElementById('lang-title')!;
const langBtn = document.getElementById('lang-btn') as HTMLButtonElement;
const langBtnLabel = document.getElementById('lang-btn-label')!;
const langBtnChevron = document.getElementById('lang-btn-chevron')!;

const storageTitle = document.getElementById('storage-title')!;
const storageModeBadge = document.getElementById('storage-mode-badge')!;
const meterFill = document.getElementById('meter-fill')!;
const quotaText = document.getElementById('quota-text')!;
const quotaPct = document.getElementById('quota-pct')!;

const importModeTitle = document.getElementById('import-mode-title')!;
const modeMergeBtn = document.getElementById('mode-merge-btn') as HTMLButtonElement;
const modeReplaceBtn = document.getElementById('mode-replace-btn') as HTMLButtonElement;
const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
const importBtn = document.getElementById('import-btn') as HTMLButtonElement;
const importFile = document.getElementById('import-file') as HTMLInputElement;
const exportMdBtn = document.getElementById('export-md-btn') as HTMLButtonElement;
const diagBtn = document.getElementById('diag-btn') as HTMLButtonElement;
const resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;

const menuPortal = document.getElementById('menu-portal')!;
const snackbar = document.getElementById('snackbar')!;

function getMsg() {
  const pref = ctx?.state.settings.language ?? 'auto';
  return getMessages(resolveLocale(pref, ctx?.tabLang));
}

function setBtnWithIcon(btn: HTMLButtonElement, icon: IconName, text: string, size = 14): void {
  const span = document.createElement('span');
  span.textContent = text;
  btn.replaceChildren(createSvgIcon(icon, size), span);
}

function showSnackbar(text: string, isError = false): void {
  if (snackbarTimer !== null) {
    window.clearTimeout(snackbarTimer);
  }
  snackbar.textContent = text;
  snackbar.classList.toggle('is-error', isError);
  snackbar.classList.add('is-visible');
  snackbarTimer = window.setTimeout(() => {
    snackbar.classList.remove('is-visible');
    snackbarTimer = null;
  }, 2600);
}

function switchTab(tab: 'quick' | 'settings'): void {
  closeDropdownMenu();
  const isQuick = tab === 'quick';
  tabQuick.classList.toggle('is-active', isQuick);
  tabSettings.classList.toggle('is-active', !isQuick);
  tabQuick.setAttribute('aria-selected', String(isQuick));
  tabSettings.setAttribute('aria-selected', String(!isQuick));
  panelQuick.classList.toggle('hidden', !isQuick);
  panelSettings.classList.toggle('hidden', isQuick);
}

function initStaticIcons(): void {
  activeChatIconSlot.replaceChildren(createSvgIcon('chat', 14));
  activeChatFolderChevron.replaceChildren(createSvgIcon('chevron-right', 14));
  noActiveChatIcon.replaceChildren(createSvgIcon('chat', 15));
  searchIconSlot.replaceChildren(createSvgIcon('search', 15));
  quickSearchClear.replaceChildren(createSvgIcon('close', 13));
  expandAllBtn.replaceChildren(createSvgIcon('chevrons-down', 16));
  collapseAllBtn.replaceChildren(createSvgIcon('chevrons-up', 16));
  hideIconSlot.replaceChildren(createSvgIcon('eye-off', 16));
  langIconSlot.replaceChildren(createSvgIcon('globe', 16));
  langBtnChevron.replaceChildren(createSvgIcon('chevron-right', 14));
}

function applyLocalizedLabels(): void {
  const msg = getMsg();
  titleText.textContent = msg.popupTitle;
  setBtnWithIcon(tabQuick, 'folder', msg.popupTabQuick, 14);
  setBtnWithIcon(tabSettings, 'globe', msg.popupTabSettings, 14);
  setBtnWithIcon(openGeminiBtn, 'external-link', msg.popupOpenGemini, 13);

  activeChatLabel.textContent = msg.popupCurrentChat;
  noActiveChatText.textContent = msg.popupNoActiveChat;
  quickSearchInput.placeholder = msg.popupSearchChatsPlaceholder;
  quickSearchClear.title = msg.clearSearch;
  quickSearchClear.setAttribute('aria-label', msg.clearSearch);
  expandAllBtn.title = msg.popupExpandAll;
  expandAllBtn.setAttribute('aria-label', msg.popupExpandAll);
  collapseAllBtn.title = msg.popupCollapseAll;
  collapseAllBtn.setAttribute('aria-label', msg.popupCollapseAll);

  hideTitle.textContent = msg.popupHideRecentTitle;
  hideDesc.textContent = msg.popupHideRecentDesc;

  langTitle.textContent = msg.popupLanguageTitle;
  storageTitle.textContent = msg.popupStorageTitle;
  importModeTitle.textContent = msg.popupImportModeTitle;
  modeMergeBtn.textContent = msg.popupImportMerge;
  modeReplaceBtn.textContent = msg.popupImportReplace;

  setBtnWithIcon(exportBtn, 'download', msg.popupExport, 14);
  setBtnWithIcon(importBtn, 'upload', msg.popupImport, 14);
  setBtnWithIcon(exportMdBtn, 'file-text', msg.popupExportMd, 14);
  setBtnWithIcon(diagBtn, 'terminal', msg.popupDiagnostics, 13);
  setBtnWithIcon(resetBtn, 'rotate-ccw', msg.popupResetFolders, 13);

  const currentPref: LanguagePreference = ctx?.state.settings.language ?? 'auto';
  const langMatch = LOCALE_ENDONYMS.find((l) => l.value === currentPref);
  langBtnLabel.textContent = langMatch ? langMatch.label : msg.popupLanguageAuto;
}

function flattenFoldersWithPaths(
  state: AccountState
): Array<{ id: string; name: string; path: string; depth: number; color: string }> {
  const result: Array<{ id: string; name: string; path: string; depth: number; color: string }> = [];
  const walk = (parentId: string | null, depth: number, prefix: string) => {
    for (const f of getChildFolders(state, parentId)) {
      const path = prefix ? `${prefix} / ${f.name}` : f.name;
      result.push({
        id: f.id,
        name: f.name,
        path,
        depth,
        color:
          f.color === 'default'
            ? 'var(--md-text-muted)'
            : (COLOR_HEX.get(f.color) ?? 'var(--md-text-muted)')
      });
      walk(f.id, depth + 1, path);
    }
  };
  walk(null, 0, '');
  return result;
}

function closeDropdownMenu(): void {
  activeMenuCleanup?.();
  activeMenuCleanup = null;
}

function openDropdownMenu(params: {
  trigger: HTMLButtonElement;
  options: DropdownOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
}): void {
  const wasExpanded = params.trigger.getAttribute('aria-expanded') === 'true';
  closeDropdownMenu();
  if (wasExpanded) return;

  const menu = document.createElement('div');
  menu.className = 'm3-dropdown-menu';
  menu.setAttribute('role', 'listbox');

  for (const opt of params.options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `m3-dropdown-item ${opt.value === params.selectedValue ? 'is-selected' : ''}`;
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(opt.value === params.selectedValue));
    if (opt.indent && opt.indent > 0) {
      btn.style.paddingLeft = `${10 + Math.min(opt.indent, 4) * 12}px`;
    }

    if (opt.dotColor) {
      const dot = document.createElement('span');
      dot.className = 'm3-color-dot';
      dot.style.backgroundColor = opt.dotColor;
      btn.appendChild(dot);
    }

    const label = document.createElement('span');
    label.className = 'm3-dropdown-item-label';
    label.textContent = opt.label;
    btn.appendChild(label);

    if (opt.value === params.selectedValue) {
      btn.appendChild(createSvgIcon('check', 14));
    }

    btn.addEventListener('click', () => {
      closeDropdownMenu();
      params.onSelect(opt.value);
    });

    menu.appendChild(btn);
  }

  menuPortal.appendChild(menu);

  const rect = params.trigger.getBoundingClientRect();
  const menuWidth = Math.max(rect.width, menu.offsetWidth);
  const menuHeight = menu.offsetHeight;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const left = Math.max(10, Math.min(vw - menuWidth - 10, rect.right - menuWidth));
  let top = rect.bottom + 6;
  let originY = 'top';
  if (top + menuHeight > vh - 10) {
    top = Math.max(10, rect.top - menuHeight - 6);
    originY = 'bottom';
  }

  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
  menu.style.width = `${Math.round(menuWidth)}px`;
  menu.style.setProperty('--menu-origin', `${originY} center`);

  params.trigger.setAttribute('aria-expanded', 'true');

  const onOutside = (e: PointerEvent) => {
    if (!menu.contains(e.target as Node) && !params.trigger.contains(e.target as Node)) {
      closeDropdownMenu();
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDropdownMenu();
      params.trigger.focus();
    }
  };

  const timer = window.setTimeout(() => {
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('keydown', onKey, true);
  }, 0);

  activeMenuCleanup = () => {
    window.clearTimeout(timer);
    document.removeEventListener('pointerdown', onOutside, true);
    document.removeEventListener('keydown', onKey, true);
    params.trigger.setAttribute('aria-expanded', 'false');
    menu.remove();
  };
}

function renderActiveChatCard(data: PopupContext): void {
  const msg = getMsg();
  if (!data.connected) {
    activeChatCard.classList.add('hidden');
    noActiveChatCard.classList.add('hidden');
    return;
  }

  if (!data.activeChat) {
    activeChatCard.classList.add('hidden');
    noActiveChatCard.classList.remove('hidden');
    return;
  }

  noActiveChatCard.classList.add('hidden');
  activeChatCard.classList.remove('hidden');
  activeChatTitle.textContent = data.activeChat.title || msg.untitledChat;
  activeChatTitle.title = data.activeChat.title || msg.untitledChat;

  const currentFolder = data.activeChat.folderId
    ? getFolderById(data.state, data.activeChat.folderId)
    : undefined;
  activeChatFolderLabel.textContent = currentFolder ? currentFolder.name : msg.popupUncategorized;
  activeChatFolderDot.style.backgroundColor = currentFolder
    ? currentFolder.color === 'default'
      ? 'var(--md-text-muted)'
      : (COLOR_HEX.get(currentFolder.color) ?? 'var(--md-text-muted)')
    : 'var(--md-outline-variant)';

  activeChatFolderBtn.disabled = data.state.folders.length === 0 && !data.activeChat.folderId;
}

function renderQuickSearchResults(data: PopupContext): void {
  const msg = getMsg();
  const flatFolders = flattenFoldersWithPaths(data.state);
  const folderMeta = new Map(flatFolders.map((f) => [f.id, f]));
  const allChats = Object.values(data.state.chats).sort((a, b) => b.updatedAt - a.updatedAt);

  quickSearchClear.classList.toggle('hidden', !quickQuery);

  if (allChats.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'm3-results-empty';
    empty.textContent = msg.popupEmptyQuickHint;
    quickResults.replaceChildren(empty);
    return;
  }

  const q = quickQuery.trim().toLocaleLowerCase('tr');
  const matches = q
    ? allChats.filter((chat) => {
        const meta = folderMeta.get(chat.folderId);
        return (
          chat.title.toLocaleLowerCase('tr').includes(q) ||
          (meta?.path.toLocaleLowerCase('tr').includes(q) ?? false)
        );
      })
    : allChats.slice(0, 25);

  if (matches.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'm3-results-empty';
    empty.textContent = msg.popupNoSearchMatches;
    quickResults.replaceChildren(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const chat of matches.slice(0, 40)) {
    const meta = folderMeta.get(chat.folderId) ?? getFolderById(data.state, chat.folderId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm3-result-item';

    const dot = document.createElement('span');
    dot.className = 'm3-result-dot';
    dot.style.backgroundColor =
      meta && 'color' in meta
        ? meta.color === 'default' || meta.color.startsWith('var(')
          ? 'var(--md-text-muted)'
          : COLOR_HEX.get(meta.color) ?? meta.color
        : 'var(--md-text-muted)';

    const textWrap = document.createElement('div');
    textWrap.className = 'm3-result-copy';

    const titleEl = document.createElement('span');
    titleEl.className = 'm3-result-title';
    titleEl.textContent = chat.title || msg.untitledChat;

    const folderEl = document.createElement('span');
    folderEl.className = 'm3-result-sub';
    folderEl.textContent = meta && 'path' in meta ? meta.path : (meta?.name ?? '');

    const arrow = createSvgIcon('chevron-right', 14, 'm3-result-arrow');

    textWrap.append(titleEl, folderEl);
    btn.append(dot, textWrap, arrow);

    btn.addEventListener('click', () => {
      void openChatFromPopup(chat.id);
    });

    frag.appendChild(btn);
  }

  quickResults.replaceChildren(frag);
}

function renderContext(data: PopupContext): void {
  ctx = data;
  applyLocalizedLabels();
  const msg = getMsg();
  const folderCount = data.state.folders.length;
  const chatCount = Object.keys(data.state.chats).length;

  statsText.textContent = msg.popupStats(folderCount, chatCount);
  connDot.classList.toggle('is-online', data.connected);
  connBadge.textContent = data.connected ? 'ON' : 'OFF';
  connBadge.classList.toggle('is-online', data.connected);
  openGeminiBtn.classList.toggle('hidden', data.connected);

  connDesc.textContent = data.connected ? msg.popupConnected : msg.popupOffline;
  const accountLabel = data.identity.label || data.identity.key;
  accountValue.textContent = accountLabel;
  accountAvatar.textContent = (accountLabel.trim()[0] || 'G').toUpperCase();

  hideToggle.checked = data.state.settings.hideCategorizedFromRecent;
  expandAllBtn.disabled = folderCount === 0;
  collapseAllBtn.disabled = folderCount === 0;

  const isFallback = data.storageMode === 'local-fallback';
  storageModeBadge.textContent = isFallback ? msg.popupLocalFallbackMode : msg.popupSyncMode;
  storageModeBadge.classList.toggle('is-fallback', isFallback);
  storageModeBadge.classList.toggle('is-sync', !isFallback);

  const kbUsed = (data.syncBytesInUse / 1024).toFixed(1);
  const kbTotal = Math.round(SYNC_QUOTA_BYTES / 1024);
  const ratio = Math.max(0, Math.min(1, data.syncBytesInUse / SYNC_QUOTA_BYTES));
  const pct = Math.round(ratio * 100);
  meterFill.style.transform = `scaleX(${ratio})`;
  quotaText.textContent = `${kbUsed} KB / ${kbTotal} KB`;
  quotaPct.textContent = `${pct}%`;

  diagBtn.disabled = !data.connected;
  resetBtn.disabled = folderCount === 0 && chatCount === 0;

  renderActiveChatCard(data);
  renderQuickSearchResults(data);
}

async function openChatFromPopup(chatId: string): Promise<void> {
  if (ctx?.connected && ctx.tabId !== null) {
    await sendTabMessage(ctx.tabId, { type: 'GFE_OPEN_CHAT', chatId });
    window.close();
    return;
  }

  let pathname = '';
  if (ctx?.tabUrl) {
    try {
      pathname = new URL(ctx.tabUrl).pathname;
    } catch {
      pathname = '';
    }
  }
  const url = `https://gemini.google.com${buildChatUrl(chatId, pathname)}`;
  await chrome.tabs.create({ url });
  window.close();
}

async function queryActiveGeminiTab(): Promise<chrome.tabs.Tab | null> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (tab?.id && tab.url?.startsWith('https://gemini.google.com/')) {
    return tab;
  }
  return null;
}

async function sendTabMessage<T>(tabId: number, payload: RuntimeMessage): Promise<T | null> {
  try {
    return (await chrome.tabs.sendMessage(tabId, payload)) as T;
  } catch {
    return null;
  }
}

async function refreshFromActiveTab(): Promise<void> {
  if (!ctx?.connected || ctx.tabId === null) return;
  const refreshed = await sendTabMessage<StatusResponse>(ctx.tabId, { type: 'GFE_GET_STATUS' });
  if (refreshed?.ok) {
    renderContext({
      tabId: ctx.tabId,
      tabUrl: ctx.tabUrl,
      tabLang: refreshed.health.htmlLang || ctx.tabLang,
      connected: true,
      identity: refreshed.identity,
      state: refreshed.state,
      storageMode: refreshed.storageMode,
      syncBytesInUse: refreshed.syncBytesInUse,
      activeChat: refreshed.activeChat
    });
  }
}

async function init(): Promise<void> {
  initStaticIcons();
  applyLocalizedLabels();

  const tab = await queryActiveGeminiTab();
  if (tab?.id) {
    const res = await sendTabMessage<StatusResponse>(tab.id, { type: 'GFE_GET_STATUS' });
    if (res?.ok) {
      renderContext({
        tabId: tab.id,
        tabUrl: tab.url || '',
        tabLang: res.health.htmlLang || null,
        connected: true,
        identity: res.identity,
        state: res.state,
        storageMode: res.storageMode,
        syncBytesInUse: res.syncBytesInUse,
        activeChat: res.activeChat
      });
      return;
    }
  }

  const last = (await store.getLastActiveAccount()) ?? { key: 'u_0', label: 'Default account' };
  const loaded = await store.load(last.key);
  const syncBytesInUse = await store.getSyncBytesInUse();

  renderContext({
    tabId: null,
    tabUrl: '',
    tabLang: null,
    connected: false,
    identity: { key: last.key, source: 'default', label: last.label },
    state: loaded.state,
    storageMode: loaded.storageMode,
    syncBytesInUse,
    activeChat: null
  });
}

tabQuick.addEventListener('click', () => switchTab('quick'));
tabSettings.addEventListener('click', () => switchTab('settings'));

openGeminiBtn.addEventListener('click', () => {
  void chrome.tabs.create({ url: 'https://gemini.google.com/app' }).then(() => window.close());
});

quickSearchInput.addEventListener('input', () => {
  quickQuery = quickSearchInput.value;
  if (ctx) renderQuickSearchResults(ctx);
});

quickSearchClear.addEventListener('click', () => {
  quickQuery = '';
  quickSearchInput.value = '';
  if (ctx) renderQuickSearchResults(ctx);
  quickSearchInput.focus();
});

activeChatFolderBtn.addEventListener('click', () => {
  if (!ctx?.connected || ctx.tabId === null || !ctx.activeChat) return;
  const msg = getMsg();
  const options: DropdownOption[] = [
    {
      value: '',
      label: msg.popupUncategorized,
      dotColor: 'var(--md-outline-variant)'
    },
    ...flattenFoldersWithPaths(ctx.state).map((f) => ({
      value: f.id,
      label: f.name,
      dotColor: f.color,
      indent: f.depth
    }))
  ];

  openDropdownMenu({
    trigger: activeChatFolderBtn,
    options,
    selectedValue: ctx.activeChat.folderId ?? '',
    onSelect: (value) => {
      void (async () => {
        if (!ctx?.connected || ctx.tabId === null || !ctx.activeChat) return;
        const folderId = value || null;
        await sendTabMessage(ctx.tabId, {
          type: 'GFE_ASSIGN_ACTIVE_CHAT',
          chatId: ctx.activeChat.id,
          title: ctx.activeChat.title,
          folderId
        });
        await refreshFromActiveTab();
        const curMsg = getMsg();
        if (folderId) {
          const folder = getFolderById(ctx.state, folderId);
          if (folder) showSnackbar(curMsg.toastMovedToFolder(folder.name));
        } else {
          showSnackbar(curMsg.toastRemovedFromFolder);
        }
      })();
    }
  });
});

langBtn.addEventListener('click', () => {
  if (!ctx) return;
  const msg = getMsg();
  const options: DropdownOption[] = [
    { value: 'auto', label: msg.popupLanguageAuto },
    ...LOCALE_ENDONYMS.map((item) => ({ value: item.value, label: item.label }))
  ];

  openDropdownMenu({
    trigger: langBtn,
    options,
    selectedValue: ctx.state.settings.language ?? 'auto',
    onSelect: (value) => {
      void (async () => {
        if (!ctx) return;
        const language = value as LanguagePreference;
        const nextState: AccountState = {
          ...ctx.state,
          settings: { ...ctx.state.settings, language },
          updatedAt: Date.now()
        };

        if (ctx.connected && ctx.tabId !== null) {
          await sendTabMessage(ctx.tabId, { type: 'GFE_SET_LANGUAGE', language });
          await refreshFromActiveTab();
          return;
        }

        const saved = await store.save(ctx.identity.key, nextState, ctx.identity.label);
        renderContext({
          ...ctx,
          state: nextState,
          storageMode: saved.storageMode,
          syncBytesInUse: saved.syncBytesInUse
        });
      })();
    }
  });
});

async function handleExpandCollapse(collapsed: boolean): Promise<void> {
  if (!ctx) return;
  const msg = getMsg();
  if (ctx.connected && ctx.tabId !== null) {
    await sendTabMessage(ctx.tabId, { type: 'GFE_EXPAND_COLLAPSE_ALL', collapsed });
    await refreshFromActiveTab();
  } else {
    const nextState = setAllFoldersCollapsed(ctx.state, collapsed);
    const saved = await store.save(ctx.identity.key, nextState, ctx.identity.label);
    renderContext({
      ...ctx,
      state: nextState,
      storageMode: saved.storageMode,
      syncBytesInUse: saved.syncBytesInUse
    });
  }
  showSnackbar(collapsed ? msg.popupCollapsedAll : msg.popupExpandedAll);
}

expandAllBtn.addEventListener('click', () => void handleExpandCollapse(false));
collapseAllBtn.addEventListener('click', () => void handleExpandCollapse(true));

hideToggle.addEventListener('change', async () => {
  if (!ctx) return;
  const hide = hideToggle.checked;
  const nextState: AccountState = {
    ...ctx.state,
    settings: { ...ctx.state.settings, hideCategorizedFromRecent: hide },
    updatedAt: Date.now()
  };

  if (ctx.connected && ctx.tabId !== null) {
    await sendTabMessage(ctx.tabId, { type: 'GFE_SET_HIDE_RECENT', hide });
    await refreshFromActiveTab();
    return;
  }

  const saved = await store.save(ctx.identity.key, nextState, ctx.identity.label);
  renderContext({
    ...ctx,
    state: nextState,
    storageMode: saved.storageMode,
    syncBytesInUse: saved.syncBytesInUse
  });
});

modeMergeBtn.addEventListener('click', () => {
  importMode = 'merge';
  modeMergeBtn.classList.add('is-active');
  modeReplaceBtn.classList.remove('is-active');
});

modeReplaceBtn.addEventListener('click', () => {
  importMode = 'replace';
  modeReplaceBtn.classList.add('is-active');
  modeMergeBtn.classList.remove('is-active');
});

exportBtn.addEventListener('click', () => {
  if (!ctx) return;
  const msg = getMsg();
  const payload = createExportPayload(ctx.state, ctx.identity.key, ctx.identity.label);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const date = new Date().toISOString().slice(0, 10);

  const a = document.createElement('a');
  a.href = url;
  a.download = `gemini-folders-backup-${date}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showSnackbar(msg.popupExported);
});

exportMdBtn.addEventListener('click', () => {
  if (!ctx) return;
  const msg = getMsg();
  const md = exportStateToMarkdown(ctx.state);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const date = new Date().toISOString().slice(0, 10);

  const a = document.createElement('a');
  a.href = url;
  a.download = `gemini-folders-${date}.md`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showSnackbar(msg.popupExportedMd);
});

importBtn.addEventListener('click', () => {
  importFile.value = '';
  importFile.click();
});

importFile.addEventListener('change', async () => {
  if (!ctx) return;
  const file = importFile.files?.[0];
  if (!file) return;
  const msg = getMsg();

  try {
    const raw = await file.text();
    const imported = parseImportPayload(raw);
    const folderCount = imported.folders.length;
    const chatCount = Object.keys(imported.chats).length;

    const confirmText =
      importMode === 'merge'
        ? msg.popupImportMergeConfirm(folderCount, chatCount)
        : msg.popupImportConfirm(folderCount, chatCount);
    if (!window.confirm(confirmText)) {
      return;
    }

    let nextState: AccountState;
    let feedbackText: string;

    if (importMode === 'merge') {
      const merged = mergeAccountStates(ctx.state, imported);
      nextState = merged.state;
      feedbackText = msg.popupImportedMerge(merged.addedFolders, merged.addedChats);
    } else {
      nextState = { ...imported, updatedAt: Date.now() };
      feedbackText = msg.popupImported(folderCount, chatCount);
    }

    const saved = await store.save(ctx.identity.key, nextState, ctx.identity.label);
    if (ctx.connected && ctx.tabId !== null) {
      await sendTabMessage(ctx.tabId, { type: 'GFE_RELOAD_STATE' });
      await refreshFromActiveTab();
    } else {
      renderContext({
        ...ctx,
        state: nextState,
        storageMode: saved.storageMode,
        syncBytesInUse: saved.syncBytesInUse
      });
    }
    showSnackbar(feedbackText);
  } catch {
    showSnackbar(msg.popupImportError, true);
  }
});

diagBtn.addEventListener('click', async () => {
  const msg = getMsg();
  if (!ctx?.connected || ctx.tabId === null) {
    showSnackbar(msg.popupDiagnosticsFailed, true);
    return;
  }

  const res = await sendTabMessage<{ ok: boolean; diagnostics?: unknown }>(ctx.tabId, {
    type: 'GFE_GET_DIAGNOSTICS'
  });
  if (!res?.ok || !res.diagnostics) {
    showSnackbar(msg.popupDiagnosticsFailed, true);
    return;
  }

  try {
    await navigator.clipboard.writeText(JSON.stringify(res.diagnostics, null, 2));
    showSnackbar(msg.popupDiagnosticsCopied);
  } catch {
    showSnackbar(msg.popupDiagnosticsFailed, true);
  }
});

resetBtn.addEventListener('click', async () => {
  if (!ctx) return;
  const msg = getMsg();
  if (!window.confirm(msg.popupResetConfirm)) return;

  const cleared: AccountState = {
    ...createEmptyState(),
    settings: { ...ctx.state.settings },
    updatedAt: Date.now()
  };

  const saved = await store.save(ctx.identity.key, cleared, ctx.identity.label);
  if (ctx.connected && ctx.tabId !== null) {
    await sendTabMessage(ctx.tabId, { type: 'GFE_RELOAD_STATE' });
    await refreshFromActiveTab();
  } else {
    renderContext({
      ...ctx,
      state: cleared,
      storageMode: saved.storageMode,
      syncBytesInUse: saved.syncBytesInUse
    });
  }
  showSnackbar(msg.popupResetDone);
});

void init();
