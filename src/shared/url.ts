const CHAT_ID_RE = /\/app\/([a-zA-Z0-9_-]+)/;
const ACCOUNT_INDEX_RE = /^\/u\/(\d+)(?:\/|$)/;
const EMAIL_RE = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;

/**
 * Extracts a standard Gemini conversation ID from a URL or pathname.
 * Ignores non-app routes (like /gem/...) and bare /app without an ID.
 */
export function extractChatIdFromUrl(urlOrPath: string): string | null {
  if (!urlOrPath) return null;
  let pathname = urlOrPath;
  if (/^https?:\/\//i.test(urlOrPath)) {
    try {
      pathname = new URL(urlOrPath).pathname;
    } catch {
      return null;
    }
  } else {
    const queryIdx = pathname.indexOf('?');
    if (queryIdx !== -1) pathname = pathname.slice(0, queryIdx);
    const hashIdx = pathname.indexOf('#');
    if (hashIdx !== -1) pathname = pathname.slice(0, hashIdx);
  }

  if (pathname.includes('/gem/')) {
    return null;
  }

  const match = CHAT_ID_RE.exec(pathname);
  return match?.[1] ?? null;
}

/**
 * Extracts `/u/<N>` Google multi-account index if present.
 */
export function extractAccountIndexFromPath(pathname: string): string | null {
  if (!pathname) return null;
  const match = ACCOUNT_INDEX_RE.exec(pathname);
  return match?.[1] ?? null;
}

/**
 * Builds a relative Gemini chat URL preserving `/u/<N>` prefix when present.
 */
export function buildChatUrl(chatId: string, currentPathname?: string): string {
  const safeId = encodeURIComponent(chatId);
  const accountIdx = currentPathname ? extractAccountIndexFromPath(currentPathname) : null;
  return accountIdx ? `/u/${accountIdx}/app/${safeId}` : `/app/${safeId}`;
}

/**
 * Extracts an email address from an aria-label attribute on Google's account switcher.
 */
export function extractEmailFromAriaLabel(ariaLabel: string | null | undefined): string | null {
  if (!ariaLabel) return null;
  const match = EMAIL_RE.exec(ariaLabel);
  return match?.[1] ? match[1].trim().toLowerCase() : null;
}

/**
 * Dual 32-bit FNV-1a hash producing a compact 16-hex deterministic key (`e_<16hex>`).
 */
export function hashEmailToAccountKey(email: string): string {
  const normalized = email.trim().toLowerCase();
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;

  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= code + i * 31;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }

  return `e_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Masks an email for UI display without exposing full PII in storage metadata or diagnostics.
 */
export function maskEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return trimmed;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  if (local.length <= 2) {
    return `${local[0] ?? '*'}*@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}
