import { detectLocale, getMessages } from '../shared/i18n';
import {
  AccountStore,
  SYNC_QUOTA_BYTES,
  createExportPayload,
  parseImportPayload
} from '../shared/storage';
import type { AccountIdentity, AccountState, RuntimeMessage, StatusResponse, StorageMode } from '../shared/types';

const store = new AccountStore();

interface PopupContext {
  tabId: number | null;
  connected: boolean;
  identity: AccountIdentity;
  state: AccountState;
  storageMode: StorageMode;
  syncBytesInUse: number;
}

let ctx: PopupContext | null = null;
const locale = detectLocale();
const msg = getMessages(locale);

const titleText = document.getElementById('title-text')!;
const statsText = document.getElementById('stats-text')!;
const connBadge = document.getElementById('conn-badge')!;
const connDesc = document.getElementById('conn-desc')!;
const accountLabelTitle = document.getElementById('account-label-title')!;
const accountValue = document.getElementById('account-value')!;
const hideTitle = document.getElementById('hide-title')!;
const hideDesc = document.getElementById('hide-desc')!;
const hideToggle = document.getElementById('hide-toggle') as HTMLInputElement;
const storageTitle = document.getElementById('storage-title')!;
const storageModeBadge = document.getElementById('storage-mode-badge')!;
const meterFill = document.getElementById('meter-fill')!;
const quotaText = document.getElementById('quota-text')!;
const quotaPct = document.getElementById('quota-pct')!;
const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
const importBtn = document.getElementById('import-btn') as HTMLButtonElement;
const importFile = document.getElementById('import-file') as HTMLInputElement;
const diagBtn = document.getElementById('diag-btn') as HTMLButtonElement;
const feedback = document.getElementById('feedback')!;

function setFeedback(text: string, isError = false): void {
  feedback.textContent = text;
  feedback.classList.toggle('is-error', isError);
}

function applyStaticLabels(): void {
  titleText.textContent = msg.popupTitle;
  accountLabelTitle.textContent = msg.popupAccount;
  hideTitle.textContent = msg.popupHideRecentTitle;
  hideDesc.textContent = msg.popupHideRecentDesc;
  storageTitle.textContent = msg.popupStorageTitle;
  exportBtn.textContent = msg.popupExport;
  importBtn.textContent = msg.popupImport;
  diagBtn.textContent = msg.popupDiagnostics;
}

function renderContext(data: PopupContext): void {
  ctx = data;
  const folderCount = data.state.folders.length;
  const chatCount = Object.keys(data.state.chats).length;

  statsText.textContent = msg.popupStats(folderCount, chatCount);
  connBadge.textContent = data.connected ? 'ON' : 'OFF';
  connBadge.className = `status-pill ${data.connected ? 'status-online' : 'status-offline'}`;
  connDesc.textContent = data.connected ? msg.popupConnected : msg.popupOffline;
  accountValue.textContent = data.identity.label || data.identity.key;

  hideToggle.checked = data.state.settings.hideCategorizedFromRecent;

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

async function init(): Promise<void> {
  applyStaticLabels();

  const tab = await queryActiveGeminiTab();
  if (tab?.id) {
    const res = await sendTabMessage<StatusResponse>(tab.id, { type: 'GFE_GET_STATUS' });
    if (res?.ok) {
      renderContext({
        tabId: tab.id,
        connected: true,
        identity: res.identity,
        state: res.state,
        storageMode: res.storageMode,
        syncBytesInUse: res.syncBytesInUse
      });
      return;
    }
  }

  const last = (await store.getLastActiveAccount()) ?? { key: 'u_0', label: 'Default account' };
  const loaded = await store.load(last.key);
  const syncBytesInUse = await store.getSyncBytesInUse();

  renderContext({
    tabId: null,
    connected: false,
    identity: { key: last.key, source: 'default', label: last.label },
    state: loaded.state,
    storageMode: loaded.storageMode,
    syncBytesInUse
  });
}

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
    const refreshed = await sendTabMessage<StatusResponse>(ctx.tabId, { type: 'GFE_GET_STATUS' });
    if (refreshed?.ok) {
      renderContext({
        tabId: ctx.tabId,
        connected: true,
        identity: refreshed.identity,
        state: refreshed.state,
        storageMode: refreshed.storageMode,
        syncBytesInUse: refreshed.syncBytesInUse
      });
      return;
    }
  }

  const saved = await store.save(ctx.identity.key, nextState, ctx.identity.label);
  renderContext({
    ...ctx,
    state: nextState,
    storageMode: saved.storageMode,
    syncBytesInUse: saved.syncBytesInUse
  });
});

exportBtn.addEventListener('click', () => {
  if (!ctx) return;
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

importBtn.addEventListener('click', () => {
  importFile.value = '';
  importFile.click();
});

importFile.addEventListener('change', async () => {
  if (!ctx) return;
  const file = importFile.files?.[0];
  if (!file) return;

  try {
    const raw = await file.text();
    const imported = parseImportPayload(raw);
    const folderCount = imported.folders.length;
    const chatCount = Object.keys(imported.chats).length;

    if (!window.confirm(msg.popupImportConfirm(folderCount, chatCount))) {
      return;
    }

    const stamped: AccountState = { ...imported, updatedAt: Date.now() };
    const saved = await store.save(ctx.identity.key, stamped, ctx.identity.label);
    if (ctx.connected && ctx.tabId !== null) {
      await sendTabMessage(ctx.tabId, { type: 'GFE_RELOAD_STATE' });
    }
    renderContext({
      ...ctx,
      state: stamped,
      storageMode: saved.storageMode,
      syncBytesInUse: saved.syncBytesInUse
    });
    setFeedback(msg.popupImported(folderCount, chatCount));
  } catch {
    setFeedback(msg.popupImportError, true);
  }
});

diagBtn.addEventListener('click', async () => {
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

void init();
