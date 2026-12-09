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

let ctx: PopupContext | null = null;
let importMode: 'merge' | 'replace' = 'merge';
let quickQuery = '';

const titleText = document.getElementById('title-text')!;
const statsText = document.getElementById('stats-text')!;
const openGeminiBtn = document.getElementById('open-gemini-btn') as HTMLButtonElement;
const connBadge = document.getElementById('conn-badge')!;
const tabQuick = document.getElementById('tab-quick') as HTMLButtonElement;
const tabSettings = document.getElementById('tab-settings') as HTMLButtonElement;
const panelQuick = document.getElementById('panel-quick')!;
const panelSettings = document.getElementById('panel-settings')!;

const activeChatCard = document.getElementById('active-chat-card')!;
const noActiveChatCard = document.getElementById('no-active-chat-card')!;
const activeChatLabel = document.getElementById('active-chat-label')!;
const activeChatTitle = document.getElementById('active-chat-title')!;
const activeChatFolderSelect = document.getElementById('active-chat-folder') as HTMLSelectElement;
const noActiveChatText = document.getElementById('no-active-chat-text')!;

const searchIconSlot = document.getElementById('search-icon-slot')!;
const quickSearchInput = document.getElementById('quick-search') as HTMLInputElement;
const quickSearchClear = document.getElementById('quick-search-clear') as HTMLButtonElement;
const expandAllBtn = document.getElementById('expand-all-btn') as HTMLButtonElement;
const collapseAllBtn = document.getElementById('collapse-all-btn') as HTMLButtonElement;
const quickResults = document.getElementById('quick-results')!;

const hideTitle = document.getElementById('hide-title')!;
const hideDesc = document.getElementById('hide-desc')!;
const hideToggle = document.getElementById('hide-toggle') as HTMLInputElement;

const accountLabelTitle = document.getElementById('account-label-title')!;
const accountValue = document.getElementById('account-value')!;
const connDesc = document.getElementById('conn-desc')!;
const langIconSlot = document.getElementById('lang-icon-slot')!;
const langTitle = document.getElementById('lang-title')!;
const langSelect = document.getElementById('lang-select') as HTMLSelectElement;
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
const feedback = document.getElementById('feedback')!;

function getMsg() {
  const pref = ctx?.state.settings.language ?? 'auto';
  return getMessages(resolveLocale(pref, ctx?.tabLang));
}

function setBtnWithIcon(btn: HTMLButtonElement, icon: IconName, text: string, size = 14): void {
  const span = document.createElement('span');
  span.textContent = text;
  btn.replaceChildren(createSvgIcon(icon, size), span);
}

function setFeedback(text: string, isError = false): void {
  feedback.textContent = text;
  feedback.classList.toggle('is-error', isError);
}

function switchTab(tab: 'quick' | 'settings'): void {
  const isQuick = tab === 'quick';
  tabQuick.classList.toggle('is-active', isQuick);
  tabSettings.classList.toggle('is-active', !isQuick);
  tabQuick.setAttribute('aria-selected', String(isQuick));
  tabSettings.setAttribute('aria-selected', String(!isQuick));
  panelQuick.classList.toggle('hidden', !isQuick);
  panelSettings.classList.toggle('hidden', isQuick);
}

function initStaticIcons(): void {
  searchIconSlot.replaceChildren(createSvgIcon('search', 14));
  quickSearchClear.replaceChildren(createSvgIcon('close', 13));
  expandAllBtn.replaceChildren(createSvgIcon('chevrons-down', 15));
  collapseAllBtn.replaceChildren(createSvgIcon('chevrons-up', 15));
  langIconSlot.replaceChildren(createSvgIcon('globe', 15));
}

function applyLocalizedLabels(): void {
  const msg = getMsg();
  titleText.textContent = msg.popupTitle;
  tabQuick.textContent = msg.popupTabQuick;
  tabSettings.textContent = msg.popupTabSettings;
  setBtnWithIcon(openGeminiBtn, 'external-link', msg.popupOpenGemini, 12);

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

  accountLabelTitle.textContent = msg.popupAccount;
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

  populateLanguageSelect();
}

function populateLanguageSelect(): void {
  const msg = getMsg();
  const currentPref: LanguagePreference = ctx?.state.settings.language ?? 'auto';
  const frag = document.createDocumentFragment();

  const autoOpt = document.createElement('option');
  autoOpt.value = 'auto';
  autoOpt.textContent = msg.popupLanguageAuto;
  frag.appendChild(autoOpt);

  for (const item of LOCALE_ENDONYMS) {
    const opt = document.createElement('option');
    opt.value = item.value;
    opt.textContent = item.label;
    frag.appendChild(opt);
  }

  langSelect.replaceChildren(frag);
  langSelect.value = currentPref;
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
        color: f.color === 'default' ? 'var(--text-muted)' : (COLOR_HEX.get(f.color) ?? 'var(--text-muted)')
      });
      walk(f.id, depth + 1, path);
    }
  };
  walk(null, 0, '');
  return result;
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

  const frag = document.createDocumentFragment();
  const noneOpt = document.createElement('option');
  noneOpt.value = '';
  noneOpt.textContent = msg.popupUncategorized;
  frag.appendChild(noneOpt);

  for (const folder of flattenFoldersWithPaths(data.state)) {
    const opt = document.createElement('option');
    opt.value = folder.id;
    const indent = folder.depth > 0 ? `${'  '.repeat(folder.depth)}↳ ` : '';
    opt.textContent = `${indent}${folder.name}`;
    frag.appendChild(opt);
  }

  activeChatFolderSelect.replaceChildren(frag);
  activeChatFolderSelect.value = data.activeChat.folderId ?? '';
  activeChatFolderSelect.disabled = data.state.folders.length === 0 && !data.activeChat.folderId;
}

function renderQuickSearchResults(data: PopupContext): void {
  const msg = getMsg();
  const flatFolders = flattenFoldersWithPaths(data.state);
  const folderMeta = new Map(flatFolders.map((f) => [f.id, f]));
  const allChats = Object.values(data.state.chats).sort((a, b) => b.updatedAt - a.updatedAt);

  quickSearchClear.classList.toggle('hidden', !quickQuery);

  if (allChats.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'quick-empty';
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
    empty.className = 'quick-empty';
    empty.textContent = msg.popupNoSearchMatches;
    quickResults.replaceChildren(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const chat of matches.slice(0, 40)) {
    const meta = folderMeta.get(chat.folderId) ?? getFolderById(data.state, chat.folderId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quick-item';

    const dot = document.createElement('span');
    dot.className = 'quick-dot';
    dot.style.backgroundColor =
      meta && 'color' in meta
        ? meta.color === 'default' || meta.color.startsWith('var(')
          ? 'var(--text-muted)'
          : COLOR_HEX.get(meta.color) ?? meta.color
        : 'var(--text-muted)';

    const textWrap = document.createElement('div');
    textWrap.className = 'quick-item-text';

    const titleEl = document.createElement('span');
    titleEl.className = 'quick-item-title';
    titleEl.textContent = chat.title || msg.untitledChat;

    const folderEl = document.createElement('span');
    folderEl.className = 'quick-item-folder';
    folderEl.textContent = meta && 'path' in meta ? meta.path : (meta?.name ?? '');

    textWrap.append(titleEl, folderEl);
    btn.append(dot, textWrap);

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
  connBadge.textContent = data.connected ? 'ON' : 'OFF';
  connBadge.className = `status-pill ${data.connected ? 'status-online' : 'status-offline'}`;
  openGeminiBtn.classList.toggle('hidden', data.connected);

  connDesc.textContent = data.connected ? msg.popupConnected : msg.popupOffline;
  accountValue.textContent = data.identity.label || data.identity.key;

  hideToggle.checked = data.state.settings.hideCategorizedFromRecent;
  expandAllBtn.disabled = folderCount === 0;
  collapseAllBtn.disabled = folderCount === 0;

  const isFallback = data.storageMode === 'local-fallback';
  storageModeBadge.textContent = isFallback ? msg.popupLocalFallbackMode : msg.popupSyncMode;
  storageModeBadge.classList.toggle('is-fallback', isFallback);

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

activeChatFolderSelect.addEventListener('change', async () => {
  if (!ctx?.connected || ctx.tabId === null || !ctx.activeChat) return;
  const folderId = activeChatFolderSelect.value || null;
  await sendTabMessage(ctx.tabId, {
    type: 'GFE_ASSIGN_ACTIVE_CHAT',
    chatId: ctx.activeChat.id,
    title: ctx.activeChat.title,
    folderId
  });
  await refreshFromActiveTab();
  const msg = getMsg();
  if (folderId) {
    const folder = getFolderById(ctx.state, folderId);
    if (folder) setFeedback(msg.toastMovedToFolder(folder.name));
  } else {
    setFeedback(msg.toastRemovedFromFolder);
  }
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
  setFeedback(collapsed ? msg.popupCollapsedAll : msg.popupExpandedAll);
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

langSelect.addEventListener('change', async () => {
  if (!ctx) return;
  const language = langSelect.value as LanguagePreference;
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
  setFeedback(msg.popupExported);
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
  setFeedback(msg.popupExportedMd);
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
    setFeedback(feedbackText);
  } catch {
    setFeedback(msg.popupImportError, true);
  }
});

diagBtn.addEventListener('click', async () => {
  const msg = getMsg();
  if (!ctx?.connected || ctx.tabId === null) {
    setFeedback(msg.popupDiagnosticsFailed, true);
    return;
  }

  const res = await sendTabMessage<{ ok: boolean; diagnostics?: unknown }>(ctx.tabId, {
    type: 'GFE_GET_DIAGNOSTICS'
  });
  if (!res?.ok || !res.diagnostics) {
    setFeedback(msg.popupDiagnosticsFailed, true);
    return;
  }

  try {
    await navigator.clipboard.writeText(JSON.stringify(res.diagnostics, null, 2));
    setFeedback(msg.popupDiagnosticsCopied);
  } catch {
    setFeedback(msg.popupDiagnosticsFailed, true);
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
  setFeedback(msg.popupResetDone);
});

void init();
