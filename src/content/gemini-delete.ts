import { extractChatIdFromUrl } from '../shared/url';

export type DeleteChatFailReason =
  | 'not-in-dom'
  | 'menu-trigger-missing'
  | 'delete-item-missing'
  | 'confirm-missing'
  | 'aborted'
  | 'timeout';

export type DeleteChatResult =
  | { ok: true }
  | { ok: false; reason: DeleteChatFailReason };

const DELETE_TEXT_RE =
  /^(sil|sohbeti sil|kalıcı olarak sil|delete|delete chat|delete permanently|eliminar|eliminar chat|eliminar permanentemente|borrar|excluir|excluir conversa|excluir permanentemente|apagar|löschen|chat löschen|endgültig löschen|supprimer|supprimer la discussion|supprimer définitivement|削除|チャットを削除|完全に削除|삭제|채팅 삭제|영구 삭제|删除|刪除|删除对话|永久删除|刪除對話)$/i;
const CANCEL_TEXT_RE =
  /^(iptal|vazgeç|kapat|cancel|close|cancelar|cerrar|fechar|abbrechen|schließen|annuler|fermer|キャンセル|閉じる|취소|닫기|取消|关闭|關閉)$/i;
const DELETE_ICON_RE = /^delete(_outline|_forever)?$/i;

function findNativeConversationItem(chatId: string): HTMLElement | null {
  const items = document.querySelectorAll('gem-nav-list-item[data-test-id="conversation"]');
  for (const item of items) {
    if (!(item instanceof HTMLElement)) continue;
    if (item.dataset.gfeChatId === chatId) return item;
    const anchor = item.querySelector('a[href*="/app/"]');
    if (anchor instanceof HTMLAnchorElement) {
      const id = extractChatIdFromUrl(anchor.getAttribute('href') || anchor.href);
      if (id === chatId) return item;
    }
  }
  return null;
}

export function isChatLoadedInNativeDom(chatId: string): boolean {
  return findNativeConversationItem(chatId) !== null;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function waitFor<T>(
  probe: () => T | null | undefined | false,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<T | null> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const result = probe();
    if (result) return result;
    await sleep(40, signal);
  }
  return null;
}

function findMenuTrigger(item: HTMLElement): HTMLButtonElement | null {
  const byTestId = item.querySelector<HTMLButtonElement>('button[data-test-id="actions-menu-button"]');
  if (byTestId) return byTestId;

  const trailingMenuBtn = item.querySelector<HTMLButtonElement>(
    '.hovered-trailing-content button[aria-haspopup="menu"]'
  );
  if (trailingMenuBtn) return trailingMenuBtn;

  const trailingBtn = item.querySelector<HTMLButtonElement>('.hovered-trailing-content button');
  if (trailingBtn) return trailingBtn;

  const buttons = item.querySelectorAll<HTMLButtonElement>('button');
  for (const btn of buttons) {
    if (!btn.classList.contains('gfe-native-move-btn') && !btn.classList.contains('gfe-native-check')) {
      return btn;
    }
  }
  return null;
}

function getButtonTextWithoutIcons(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('mat-icon, svg, [aria-hidden="true"]').forEach((n) => n.remove());
  return (clone.textContent || '').replace(/\s+/g, ' ').trim();
}

function findDeleteMenuItem(): HTMLElement | null {
  const roots: Element[] = [];
  const cdk = document.querySelector('.cdk-overlay-container');
  if (cdk) roots.push(cdk);
  roots.push(document.body);

  for (const root of roots) {
    const menus = root.querySelectorAll(
      '[role="menu"], .mat-mdc-menu-panel, gem-popover-menu'
    );
    for (const menu of menus) {
      if (menu.closest('#gfe-root, #gfe-portal')) continue;

      const byTestId = menu.querySelector<HTMLElement>('[data-test-id="delete-button"]');
      if (byTestId) return byTestId;

      const items = menu.querySelectorAll<HTMLElement>('[role="menuitem"], .mat-mdc-menu-item, button');
      for (const menuItem of items) {
        if (menuItem.closest('#gfe-root, #gfe-portal')) continue;

        const iconEl = menuItem.querySelector('mat-icon, [fonticon]');
        const iconName = (
          iconEl?.getAttribute('fonticon') ||
          iconEl?.getAttribute('data-mat-icon-name') ||
          iconEl?.textContent ||
          ''
        ).trim();
        if (DELETE_ICON_RE.test(iconName)) {
          return menuItem;
        }

        const aria = (menuItem.getAttribute('aria-label') || '').trim();
        if (DELETE_TEXT_RE.test(aria)) {
          return menuItem;
        }

        const label = getButtonTextWithoutIcons(menuItem);
        if (DELETE_TEXT_RE.test(label)) {
          return menuItem;
        }
      }
    }
  }
  return null;
}

function findDeleteConfirmDialog(): { dialog: HTMLElement; confirmBtn: HTMLButtonElement } | null {
  const roots: Element[] = [];
  const cdk = document.querySelector('.cdk-overlay-container');
  if (cdk) roots.push(cdk);
  roots.push(document.body);

  for (const root of roots) {
    const dialogs = root.querySelectorAll<HTMLElement>(
      'mat-dialog-container, [role="dialog"], [role="alertdialog"]'
    );
    for (const dialog of dialogs) {
      if (dialog.closest('#gfe-root, #gfe-portal')) continue;

      const byTestId = dialog.querySelector<HTMLButtonElement>('button[data-test-id="confirm-button"]');
      if (byTestId) {
        return { dialog, confirmBtn: byTestId };
      }

      const buttons = dialog.querySelectorAll<HTMLButtonElement>('button');
      for (const btn of buttons) {
        if (btn.dataset.testId === 'cancel-button') continue;
        const aria = (btn.getAttribute('aria-label') || '').trim();
        const text = getButtonTextWithoutIcons(btn);
        if (CANCEL_TEXT_RE.test(text) || CANCEL_TEXT_RE.test(aria)) continue;
        if (DELETE_TEXT_RE.test(text) || DELETE_TEXT_RE.test(aria)) {
          return { dialog, confirmBtn: btn };
        }
      }
    }
  }
  return null;
}

function dismissCdkMenus(): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
}

export async function deleteGeminiChatNatively(
  chatId: string,
  signal?: AbortSignal
): Promise<DeleteChatResult> {
  if (signal?.aborted) return { ok: false, reason: 'aborted' };

  const item = findNativeConversationItem(chatId);
  if (!item) {
    console.warn('[Gemini Folders] Delete skipped: not-in-dom', chatId);
    return { ok: false, reason: 'not-in-dom' };
  }

  const wasHiddenInRecent = item.classList.contains('gfe-hidden-in-recent');
  if (wasHiddenInRecent) {
    item.classList.remove('gfe-hidden-in-recent');
  }

  try {
    item.scrollIntoView({ block: 'nearest' });

    // Trigger hover events in case Angular lazily renders .hovered-trailing-content buttons
    item.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false }));
    item.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));

    const trigger = await waitFor(() => findMenuTrigger(item), 250, signal);
    if (!trigger) {
      console.warn('[Gemini Folders] Delete skipped: menu-trigger-missing');
      return { ok: false, reason: 'menu-trigger-missing' };
    }

    // Clear any lingering overlay menu before opening this row's menu
    if (document.querySelector('.cdk-overlay-container [role="menu"], .cdk-overlay-container .mat-mdc-menu-panel')) {
      dismissCdkMenus();
      await sleep(60, signal);
    }

    trigger.click();

    const deleteMenuItem = await waitFor(() => findDeleteMenuItem(), 2000, signal);
    if (!deleteMenuItem) {
      dismissCdkMenus();
      console.warn('[Gemini Folders] Delete skipped: delete-item-missing');
      return { ok: false, reason: 'delete-item-missing' };
    }

    deleteMenuItem.click();

    const confirmMatch = await waitFor(() => findDeleteConfirmDialog(), 2000, signal);
    if (!confirmMatch) {
      dismissCdkMenus();
      console.warn('[Gemini Folders] Delete skipped: confirm-missing');
      return { ok: false, reason: 'confirm-missing' };
    }

    confirmMatch.confirmBtn.click();

    const removed = await waitFor(
      () => !item.isConnected || !confirmMatch.dialog.isConnected,
      3500,
      signal
    );
    if (!removed) {
      console.warn('[Gemini Folders] Delete skipped: timeout');
      return { ok: false, reason: 'timeout' };
    }

    await sleep(160, signal);
    return { ok: true };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, reason: 'aborted' };
    }
    console.warn('[Gemini Folders] Delete skipped: timeout');
    return { ok: false, reason: 'timeout' };
  } finally {
    if (wasHiddenInRecent && item.isConnected) {
      item.classList.add('gfe-hidden-in-recent');
    }
  }
}
