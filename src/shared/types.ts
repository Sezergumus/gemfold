export const SCHEMA_VERSION = 1 as const;

export type Locale = 'en' | 'tr' | 'es' | 'pt' | 'de' | 'fr' | 'ja' | 'ko' | 'zh';
export type LanguagePreference = 'auto' | Locale;

export type FolderColorId =
  | 'default'
  | 'blue'
  | 'purple'
  | 'teal'
  | 'green'
  | 'amber'
  | 'orange'
  | 'red'
  | 'pink';

export interface FolderColorOption {
  id: FolderColorId;
  hex: string;
}

export const FOLDER_COLORS: readonly FolderColorOption[] = [
  { id: 'default', hex: '#9aa0a6' },
  { id: 'blue', hex: '#8ab4f8' },
  { id: 'purple', hex: '#c58af9' },
  { id: 'teal', hex: '#78d9ec' },
  { id: 'green', hex: '#81c995' },
  { id: 'amber', hex: '#fdd663' },
  { id: 'orange', hex: '#fcad70' },
  { id: 'red', hex: '#f28b82' },
  { id: 'pink', hex: '#ff8bcb' }
] as const;

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  color: FolderColorId;
  collapsed: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface CategorizedChat {
  id: string;
  folderId: string;
  title: string;
  order: number;
  addedAt: number;
  updatedAt: number;
}

export interface AccountSettings {
  hideCategorizedFromRecent: boolean;
  language?: LanguagePreference;
}

export interface AccountState {
  schemaVersion: typeof SCHEMA_VERSION;
  folders: Folder[];
  chats: Record<string, CategorizedChat>;
  settings: AccountSettings;
  updatedAt: number;
}

export type StorageMode = 'sync' | 'local-fallback';

export interface AccountIdentity {
  key: string;
  source: 'email-hash' | 'url-index' | 'default';
  label: string;
}

export interface ExportPayload {
  app: 'gemini-folders';
  schemaVersion: typeof SCHEMA_VERSION;
  exportedAt: number;
  accountKey: string;
  accountLabel: string;
  state: AccountState;
}

export interface DomHealth {
  mounted: boolean;
  mountStrategy: string;
  nativeConversationCount: number;
  categorizedCount: number;
  folderCount: number;
  activeChatId: string | null;
  accountSource: AccountIdentity['source'];
  storageMode: StorageMode;
  locale: Locale;
  urlPattern: string;
  htmlLang: string;
  hasInfiniteScroller: boolean;
  hasChatsSection: boolean;
  hasChatHistoryList: boolean;
  hasNavList: boolean;
  cssVarsDetected: string[];
  timestamp: number;
}

export type RuntimeMessage =
  | { type: 'GFE_GET_STATUS' }
  | { type: 'GFE_GET_DIAGNOSTICS' }
  | { type: 'GFE_SET_HIDE_RECENT'; hide: boolean }
  | { type: 'GFE_SET_LANGUAGE'; language: LanguagePreference }
  | { type: 'GFE_ASSIGN_ACTIVE_CHAT'; chatId: string; title: string; folderId: string | null }
  | { type: 'GFE_OPEN_CHAT'; chatId: string }
  | { type: 'GFE_EXPAND_COLLAPSE_ALL'; collapsed: boolean }
  | { type: 'GFE_RELOAD_STATE' };

export interface ActiveChatInfo {
  id: string;
  title: string;
  folderId: string | null;
}

export interface StatusResponse {
  ok: boolean;
  identity: AccountIdentity;
  state: AccountState;
  storageMode: StorageMode;
  syncBytesInUse: number;
  syncQuotaBytes: number;
  activeChat: ActiveChatInfo | null;
  health: DomHealth;
}
