import {
  FOLDER_COLORS,
  type AccountIdentity,
  type CategorizedChat,
  type DomHealth,
  type Folder,
  type Locale,
  type StorageMode
} from '../shared/types';
import {
  buildChatUrl,
  extractAccountIndexFromPath,
  extractChatIdFromUrl,
  extractEmailFromAriaLabel,
  hashEmailToAccountKey,
  maskEmail
} from '../shared/url';
import { createSvgIcon } from '../shared/icons';
import { detectLocale } from '../shared/i18n';

export type MountStrategy =
  | 'chat-history'
  | 'all-conversations'
  | 'nav-list-parent'
  | 'above-chats-section'
  | 'none';

export interface MountTarget {
  parent: HTMLElement;
  referenceNode: Element | null;
  strategy: MountStrategy;
}

export interface NativeConversation {
  id: string;
  title: string;
  element: HTMLElement;
  anchor: HTMLAnchorElement;
}

export interface SyncNativeDomParams {
  conversations: ReadonlyArray<NativeConversation>;
  categorizedChats: Record<string, CategorizedChat>;
  folders: ReadonlyArray<Folder>;
  hideCategorized: boolean;
  moveLabel: string;
  selectLabel: string;
  selectedIds: { has(id: string): boolean };
  onQuickMoveClick: (chatId: string, title: string, triggerBtn: HTMLElement) => void;
  onToggleSelect: (chatId: string, title: string, e: MouseEvent) => void;
}

const COLOR_HEX_MAP = new Map<string, string>(FOLDER_COLORS.map((c) => [c.id, c.hex]));

export function findMountInsertionPoint(): MountTarget | null {
  // Strategy 1 (Primary): Inside div.chat-history right before div.chat-history-list
  const chatHistoryList = document.querySelector('div.chat-history > div.chat-history-list');
  if (chatHistoryList?.parentElement instanceof HTMLElement) {
    return {
      parent: chatHistoryList.parentElement,
      referenceNode: chatHistoryList,
      strategy: 'chat-history'
    };
  }

  // Strategy 2: Before conversations-list[data-test-id="all-conversations"]
  const allConv = document.querySelector('conversations-list[data-test-id="all-conversations"]');
  if (allConv?.parentElement instanceof HTMLElement) {
    return {
      parent: allConv.parentElement,
      referenceNode: allConv,
      strategy: 'all-conversations'
    };
  }

  // Strategy 3: Before mat-nav-list[role="navigation"] containing /app/ conversations
  const navLists = document.querySelectorAll('mat-nav-list[role="navigation"]');
  for (const nav of navLists) {
    if (
      nav.parentElement instanceof HTMLElement &&
      nav.querySelector('gem-nav-list-item[data-test-id="conversation"], a[href*="/app/"]')
    ) {
      return {
        parent: nav.parentElement,
        referenceNode: nav,
        strategy: 'nav-list-parent'
      };
    }
  }

  // Strategy 4: Above expandable-section[data-test-id="chats-expandable-section"]
  const chatsSection = document.querySelector('expandable-section[data-test-id="chats-expandable-section"]');
  if (chatsSection?.parentElement instanceof HTMLElement) {
    return {
      parent: chatsSection.parentElement,
      referenceNode: chatsSection,
      strategy: 'above-chats-section'
    };
  }

  return null;
}

export function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const scroller = el.closest('infinite-scroller');
  if (scroller instanceof HTMLElement) return scroller;

  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body) {
    const cs = getComputedStyle(cur);
    if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

export function getNativeConversations(): NativeConversation[] {
  const result: NativeConversation[] = [];
  const seen = new Set<string>();

  const items = document.querySelectorAll('gem-nav-list-item[data-test-id="conversation"]');
  if (items.length > 0) {
    for (const item of items) {
      if (!(item instanceof HTMLElement)) continue;
      const anchor = item.querySelector('a[href*="/app/"]');
      if (!(anchor instanceof HTMLAnchorElement)) continue;
      const id = extractChatIdFromUrl(anchor.getAttribute('href') || anchor.href);
      if (!id || seen.has(id)) continue;
      seen.add(id);

      const title =
        (anchor.getAttribute('aria-label') || anchor.textContent || '').replace(/\s+/g, ' ').trim();
      result.push({ id, title: title || id, element: item, anchor });
    }
    return result;
  }

  // Fallback selector if gem-nav-list-item tag changes
  const fallbackAnchors = document.querySelectorAll('mat-nav-list a[href*="/app/"]');
  for (const anchor of fallbackAnchors) {
    if (!(anchor instanceof HTMLAnchorElement)) continue;
    if (anchor.closest('#gfe-root')) continue;
    const id = extractChatIdFromUrl(anchor.getAttribute('href') || anchor.href);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const row = (anchor.closest('gem-nav-list-item, [role="listitem"]') as HTMLElement | null) ?? anchor;
    const title = (anchor.getAttribute('aria-label') || anchor.textContent || '').replace(/\s+/g, ' ').trim();
    result.push({ id, title: title || id, element: row, anchor });
  }

  return result;
}

export function detectAccountIdentity(): AccountIdentity {
  const candidates = document.querySelectorAll('a[aria-label*="@"], button[aria-label*="@"]');
  for (const el of candidates) {
    const email = extractEmailFromAriaLabel(el.getAttribute('aria-label'));
    if (email) {
      return {
        key: hashEmailToAccountKey(email),
        source: 'email-hash',
        label: maskEmail(email)
      };
    }
  }

  const idx = extractAccountIndexFromPath(window.location.pathname);
  if (idx !== null) {
    return {
      key: `u_${idx}`,
      source: 'url-index',
      label: `Account #${idx}`
    };
  }

  return {
    key: 'u_0',
    source: 'default',
    label: 'Default account'
  };
}

export function getActiveChatId(): string | null {
  return extractChatIdFromUrl(window.location.pathname);
}

export function getActiveChatTitle(chatId: string): string {
  const nativeItems = document.querySelectorAll<HTMLElement>(
    'gem-nav-list-item[data-test-id="conversation"], .gfe-native-conv-item'
  );
  for (const item of nativeItems) {
    if (item.dataset.gfeChatId === chatId && item.dataset.gfeChatTitle) {
      return item.dataset.gfeChatTitle;
    }
    const anchor = item.querySelector('a[href*="/app/"]');
    if (anchor instanceof HTMLAnchorElement) {
      const id = extractChatIdFromUrl(anchor.getAttribute('href') || anchor.href);
      if (id === chatId) {
        const title = (anchor.getAttribute('aria-label') || anchor.textContent || '')
          .replace(/\s+/g, ' ')
          .trim();
        if (title) return title;
      }
    }
  }

  const headerTitle = document.querySelector('[data-test-id="conversation-title"]')?.textContent?.trim();
  if (headerTitle) return headerTitle;

  const docTitle = document.title.replace(/\s*[-–|]\s*Gemini\s*$/i, '').trim();
  if (docTitle && !/^gemini$/i.test(docTitle)) return docTitle;

  return '';
}

export function navigateToChat(chatId: string): void {
  const targetUrl = buildChatUrl(chatId, window.location.pathname);
  const anchors = document.querySelectorAll('a[href*="/app/"]');
  for (const anchor of anchors) {
    if (!(anchor instanceof HTMLAnchorElement)) continue;
    if (anchor.closest('#gfe-root')) continue;
    const id = extractChatIdFromUrl(anchor.getAttribute('href') || anchor.href);
    if (id === chatId) {
      const startPath = window.location.pathname;
      anchor.click();
      window.setTimeout(() => {
        if (window.location.pathname === startPath && extractChatIdFromUrl(window.location.pathname) !== chatId) {
          window.location.assign(targetUrl);
        }
      }, 180);
      return;
    }
  }

  window.location.assign(targetUrl);
}

export function openChatInNewTab(chatId: string): void {
  const url = `${window.location.origin}${buildChatUrl(chatId, window.location.pathname)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function syncNativeConversationDom(params: SyncNativeDomParams): void {
  const {
    conversations,
    categorizedChats,
    folders,
    hideCategorized,
    moveLabel,
    selectLabel,
    selectedIds,
    onQuickMoveClick,
    onToggleSelect
  } = params;

  const folderMap = new Map<string, Folder>(folders.map((f) => [f.id, f]));

  for (const conv of conversations) {
    const { id, title, element, anchor } = conv;
    if (element.dataset.gfeChatId !== id) element.dataset.gfeChatId = id;
    if (element.dataset.gfeChatTitle !== title) element.dataset.gfeChatTitle = title;
    if (!element.classList.contains('gfe-native-conv-item')) {
      element.classList.add('gfe-native-conv-item');
    }

    const categorized = categorizedChats[id];
    const shouldHide = Boolean(hideCategorized && categorized);
    const showCategorizedMarker = Boolean(categorized && !shouldHide);
    const isSelected = selectedIds.has(id);

    element.classList.toggle('gfe-hidden-in-recent', shouldHide);
    element.classList.toggle('gfe-native-categorized', showCategorizedMarker);
    element.classList.toggle('gfe-selected', isSelected);

    // Subtle colored dot on categorized items when visible in Recent
    let dot = element.querySelector<HTMLElement>(':scope > .gfe-native-folder-dot');
    if (showCategorizedMarker) {
      const folder = folderMap.get(categorized!.folderId);
      const colorHex =
        folder?.color === 'default'
          ? 'var(--gfe-text-muted)'
          : (COLOR_HEX_MAP.get(folder?.color ?? 'default') ?? 'var(--gfe-text-muted)');
      const folderName = folder?.name ?? '';
      if (!dot) {
        dot = document.createElement('span');
        dot.className = 'gfe-native-folder-dot';
        dot.setAttribute('aria-hidden', 'true');
        element.appendChild(dot);
      }
      if (dot.dataset.gfeColor !== colorHex) {
        dot.dataset.gfeColor = colorHex;
        dot.style.backgroundColor = colorHex;
      }
      if (dot.title !== folderName) {
        dot.title = folderName;
      }
    } else if (dot) {
      dot.remove();
    }

    // Prevent browser native link drag from hijacking custom pointer D&D,
    // and intercept clicks during multi-select or modifier+click
    if (!anchor.dataset.gfeHooksReady) {
      anchor.dataset.gfeHooksReady = '1';
      anchor.setAttribute('draggable', 'false');
      anchor.addEventListener('dragstart', (e) => e.preventDefault());
      anchor.addEventListener(
        'click',
        (e) => {
          const inSelectMode = document.body.classList.contains('gfe-select-mode');
          if (inSelectMode || e.ctrlKey || e.metaKey || e.shiftKey) {
            e.preventDefault();
            e.stopPropagation();
            const chatId = element.dataset.gfeChatId;
            const chatTitle = element.dataset.gfeChatTitle || '';
            if (chatId) {
              onToggleSelect(chatId, chatTitle, e);
            }
          }
        },
        true
      );
    }

    // Multi-select checkbox button mounted directly on gem-nav-list-item (outside <a>)
    let checkBtn = element.querySelector<HTMLButtonElement>(':scope > .gfe-native-check');
    if (!checkBtn) {
      checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'gfe-native-check gfe-no-drag';
      checkBtn.setAttribute('role', 'checkbox');
      checkBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      checkBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const chatId = element.dataset.gfeChatId;
        const chatTitle = element.dataset.gfeChatTitle || '';
        if (chatId) {
          onToggleSelect(chatId, chatTitle, e);
        }
      });
      element.appendChild(checkBtn);
    }
    const checkedStr = String(isSelected);
    if (checkBtn.dataset.gfeChecked !== checkedStr) {
      checkBtn.dataset.gfeChecked = checkedStr;
      checkBtn.setAttribute('aria-checked', checkedStr);
      checkBtn.replaceChildren(createSvgIcon(isSelected ? 'checkbox-checked' : 'checkbox-unchecked', 16));
    }
    if (checkBtn.getAttribute('aria-label') !== selectLabel) {
      checkBtn.setAttribute('aria-label', selectLabel);
      checkBtn.title = selectLabel;
    }

    // Inject quick Move button without touching Angular's .hovered-trailing-content
    let moveBtn = element.querySelector<HTMLButtonElement>(':scope > .gfe-native-move-btn');
    if (!moveBtn) {
      moveBtn = document.createElement('button');
      moveBtn.type = 'button';
      moveBtn.className = 'gfe-native-move-btn gfe-no-drag';
      moveBtn.appendChild(createSvgIcon('folder-move', 14));
      moveBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      moveBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const chatId = element.dataset.gfeChatId;
        const chatTitle = element.dataset.gfeChatTitle || '';
        if (chatId) {
          onQuickMoveClick(chatId, chatTitle, moveBtn!);
        }
      });
      element.appendChild(moveBtn);
    }
    if (moveBtn.title !== moveLabel) {
      moveBtn.title = moveLabel;
      moveBtn.setAttribute('aria-label', moveLabel);
    }
  }
}

export function collectAnonymizedDiagnostics(params: {
  mounted: boolean;
  mountStrategy: MountStrategy;
  categorizedCount: number;
  folderCount: number;
  accountSource: AccountIdentity['source'];
  storageMode: StorageMode;
  locale?: Locale;
}): DomHealth {
  const knownVars = [
    '--gem-sys-color--surface',
    '--gem-sys-color--surface-container',
    '--gem-sys-color--surface-container-high',
    '--gem-sys-color--on-surface',
    '--gem-sys-color--on-surface-variant',
    '--gem-sys-color--primary',
    '--gem-sys-color--outline-variant'
  ];

  const cs = getComputedStyle(document.body);
  const rootCs = getComputedStyle(document.documentElement);
  const cssVarsDetected = knownVars.filter((v) =>
    Boolean((cs.getPropertyValue(v) || rootCs.getPropertyValue(v)).trim())
  );

  const redactedPath = window.location.pathname
    .replace(/(\/app\/)[a-zA-Z0-9_-]+/g, '$1<ID>')
    .replace(/(\/u\/)\d+/g, '$1<N>');

  const nativeCount = document.querySelectorAll(
    'gem-nav-list-item[data-test-id="conversation"], mat-nav-list a[href*="/app/"]'
  ).length;

  return {
    mounted: params.mounted,
    mountStrategy: params.mountStrategy,
    nativeConversationCount: nativeCount,
    categorizedCount: params.categorizedCount,
    folderCount: params.folderCount,
    activeChatId: getActiveChatId() ? '<ID>' : null,
    accountSource: params.accountSource,
    storageMode: params.storageMode,
    locale: params.locale ?? detectLocale(document.documentElement.lang),
    urlPattern: redactedPath,
    htmlLang: document.documentElement.lang || '',
    hasInfiniteScroller: Boolean(document.querySelector('infinite-scroller')),
    hasChatsSection: Boolean(document.querySelector('expandable-section[data-test-id="chats-expandable-section"]')),
    hasChatHistoryList: Boolean(document.querySelector('div.chat-history > div.chat-history-list')),
    hasNavList: Boolean(document.querySelector('mat-nav-list[role="navigation"]')),
    cssVarsDetected,
    timestamp: Date.now()
  };
}
