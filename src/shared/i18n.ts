import type { Locale } from './types';

export interface Messages {
  foldersTitle: string;
  newFolder: string;
  newSubfolder: string;
  searchPlaceholder: string;
  searchToggle: string;
  clearSearch: string;
  hideRecentOn: string;
  hideRecentOff: string;
  selectModeToggle: string;
  selectModeExit: string;
  emptyFoldersHint: string;
  noSearchResults: string;
  recentUncategorizedTitle: string;
  moveToFolder: string;
  removeFromFolder: string;
  renameFolder: string;
  folderColor: string;
  deleteFolder: string;
  folderMenu: string;
  dropToUncategorize: string;
  dropToRoot: string;
  createFolderModalTitle: string;
  createSubfolderModalTitle: string;
  renameFolderModalTitle: string;
  folderNameLabel: string;
  folderNamePlaceholder: string;
  colorLabel: string;
  cancel: string;
  create: string;
  save: string;
  deleteConfirmTitle: string;
  deleteConfirmBody: (folderName: string, subfolderCount: number, chatCount: number) => string;
  deleteConfirmReassure: string;
  deleteConfirmAction: string;
  newFolderAndMove: string;
  noFoldersYet: string;
  currentFolderBadge: string;
  undo: string;
  toastFolderDeleted: (name: string) => string;
  toastMovedToFolder: (folderName: string) => string;
  toastRemovedFromFolder: string;
  toastBulkMoved: (count: number, folderName: string) => string;
  toastBulkRemoved: (count: number) => string;
  toastChatsDeleted: (deleted: number, skipped: number) => string;
  toastDeleteSelectorError: string;
  openInNewTab: string;
  selectChat: string;
  deselectChat: string;
  deleteFromGemini: string;
  bulkMoveCount: (count: number) => string;
  bulkRemoveCount: (count: number) => string;
  bulkDeleteCount: (count: number) => string;
  clearSelection: string;
  selectedCount: (count: number) => string;
  selectAllVisible: string;
  deselectAll: string;
  selectChatsHint: string;
  bulkMove: string;
  bulkRemove: string;
  bulkDelete: string;
  deleteChatsConfirmTitle: string;
  deleteSingleChatBody: (title: string) => string;
  deleteBulkChatsBody: (count: number) => string;
  deleteChatsWarning: string;
  deleteChatsNotLoadedNote: (count: number) => string;
  deleteChatsConfirmAction: string;
  deletingProgressTitle: string;
  deletingProgressStatus: (done: number, total: number) => string;
  stopDeleting: string;
  untitledChat: string;
  colorNames: Record<string, string>;
  popupTitle: string;
  popupConnected: string;
  popupOffline: string;
  popupAccount: string;
  popupHideRecentTitle: string;
  popupHideRecentDesc: string;
  popupStorageTitle: string;
  popupSyncMode: string;
  popupLocalFallbackMode: string;
  popupExport: string;
  popupImport: string;
  popupDiagnostics: string;
  popupDiagnosticsCopied: string;
  popupDiagnosticsFailed: string;
  popupExported: string;
  popupImported: (folders: number, chats: number) => string;
  popupImportError: string;
  popupImportConfirm: (folders: number, chats: number) => string;
  popupStats: (folders: number, chats: number) => string;
}

const TR_MESSAGES: Messages = {
  foldersTitle: 'Klasörler',
  newFolder: 'Yeni klasör',
  newSubfolder: 'Alt klasör ekle',
  searchPlaceholder: 'Klasör veya sohbet ara...',
  searchToggle: 'Klasörlerde ara',
  clearSearch: 'Aramayı temizle',
  hideRecentOn: 'Klasördekiler Son Sohbetlerden gizli (göster)',
  hideRecentOff: 'Klasördekileri Son Sohbetlerden gizle',
  selectModeToggle: 'Toplu seçim modu',
  selectModeExit: 'Seçim modundan çık',
  emptyFoldersHint: 'Henüz klasör yok. + ile oluştur veya sohbetleri sürükle.',
  noSearchResults: 'Eşleşen klasör veya sohbet bulunamadı.',
  recentUncategorizedTitle: 'Klasörsüz sohbetler',
  moveToFolder: 'Klasöre taşı',
  removeFromFolder: 'Klasörden çıkar',
  renameFolder: 'Yeniden adlandır',
  folderColor: 'Renk seç',
  deleteFolder: 'Klasörü sil',
  folderMenu: 'Klasör seçenekleri',
  dropToUncategorize: 'Klasörden çıkarmak için buraya bırak',
  dropToRoot: 'Ana seviyeye taşımak için buraya bırak',
  createFolderModalTitle: 'Yeni klasör',
  createSubfolderModalTitle: 'Yeni alt klasör',
  renameFolderModalTitle: 'Klasörü yeniden adlandır',
  folderNameLabel: 'Klasör adı',
  folderNamePlaceholder: 'Örn. İş Projeleri',
  colorLabel: 'Renk',
  cancel: 'İptal',
  create: 'Oluştur',
  save: 'Kaydet',
  deleteConfirmTitle: 'Klasörü sil',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`${subfolderCount} alt klasör`);
    if (chatCount > 0) parts.push(`${chatCount} sohbet bağlantısı`);
    const extra = parts.length > 0 ? ` (${parts.join(' ve ')})` : '';
    return `"${folderName}" klasörünü silmek istediğine emin misin?${extra}`;
  },
  deleteConfirmReassure: 'Gemini’deki gerçek sohbetlerin silinmez; tüm sohbetler tekrar Son sohbetler listesine döner.',
  deleteConfirmAction: 'Klasörü sil',
  newFolderAndMove: 'Yeni klasör oluştur ve taşı',
  noFoldersYet: 'Henüz klasör yok',
  currentFolderBadge: 'Mevcut',
  undo: 'Geri al',
  toastFolderDeleted: (name) => `"${name}" klasörü kaldırıldı.`,
  toastMovedToFolder: (folderName) => `"${folderName}" klasörüne taşındı.`,
  toastRemovedFromFolder: 'Sohbet klasörden çıkarıldı.',
  toastBulkMoved: (count, folderName) => `${count} sohbet "${folderName}" klasörüne taşındı.`,
  toastBulkRemoved: (count) => `${count} sohbet klasörden çıkarıldı.`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `${deleted} sohbet Gemini’den silindi, ${skipped} sohbet atlandı.`
      : `${deleted} sohbet Gemini’den silindi.`,
  toastDeleteSelectorError: 'Gemini silme menüsü bulunamadı; arayüz güncellenmiş olabilir.',
  openInNewTab: 'Yeni sekmede aç',
  selectChat: 'Seç',
  deselectChat: 'Seçimi kaldır',
  deleteFromGemini: 'Gemini’den kalıcı sil',
  bulkMoveCount: (count) => `${count} sohbeti klasöre taşı`,
  bulkRemoveCount: (count) => `${count} sohbeti klasörden çıkar`,
  bulkDeleteCount: (count) => `${count} sohbeti Gemini’den sil`,
  clearSelection: 'Seçimi temizle',
  selectedCount: (count) => `${count} seçili`,
  selectAllVisible: 'Görünürleri seç',
  deselectAll: 'Seçimi temizle',
  selectChatsHint: 'Sohbet seç',
  bulkMove: 'Taşı',
  bulkRemove: 'Çıkar',
  bulkDelete: 'Sil',
  deleteChatsConfirmTitle: 'Sohbeti Gemini’den sil',
  deleteSingleChatBody: (title) => `"${title}" sohbetini Gemini’den kalıcı olarak silmek istediğine emin misin?`,
  deleteBulkChatsBody: (count) => `Seçili ${count} sohbeti Gemini’den kalıcı olarak silmek istediğine emin misin?`,
  deleteChatsWarning: 'Bu işlem sohbetleri Google Gemini hesabından kalıcı olarak siler ve geri alınamaz.',
  deleteChatsNotLoadedNote: (count) =>
    `Not: ${count} sohbet şu an sol listede yüklü değil. Silinmesi için aşağı kaydırıp listede yüklenmesi gerekebilir.`,
  deleteChatsConfirmAction: 'Kalıcı olarak sil',
  deletingProgressTitle: 'Sohbetler siliniyor',
  deletingProgressStatus: (done, total) => `${done} / ${total} sohbet işleniyor...`,
  stopDeleting: 'Durdur',
  untitledChat: 'Adsız sohbet',
  colorNames: {
    default: 'Varsayılan',
    blue: 'Mavi',
    purple: 'Mor',
    teal: 'Turkuaz',
    green: 'Yeşil',
    amber: 'Kehribar',
    orange: 'Turuncu',
    red: 'Kırmızı',
    pink: 'Pembe'
  },
  popupTitle: 'Gemini Klasörleri',
  popupConnected: 'Gemini sekmesi aktif',
  popupOffline: 'Aktif Gemini sekmesi bulunamadı (son hesap gösteriliyor)',
  popupAccount: 'Hesap',
  popupHideRecentTitle: 'Son sohbetlerden gizle',
  popupHideRecentDesc: 'Klasöre taşınan sohbetleri alttaki listeden gizler',
  popupStorageTitle: 'Depolama & Senkronizasyon',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: 'Yerel Yedek (Kota Aşıldı)',
  popupExport: 'JSON Dışa Aktar',
  popupImport: 'JSON İçe Aktar',
  popupDiagnostics: 'DOM Tanısı Kopyala',
  popupDiagnosticsCopied: 'Anonim DOM tanısı panoya kopyalandı.',
  popupDiagnosticsFailed: 'Tanı bilgisi için açık bir Gemini sekmesi gerekiyor.',
  popupExported: 'Yedek JSON indirildi.',
  popupImported: (folders, chats) => `İçe aktarıldı: ${folders} klasör, ${chats} sohbet.`,
  popupImportError: 'Geçersiz yedek dosyası.',
  popupImportConfirm: (folders, chats) =>
    `${folders} klasör ve ${chats} sohbet mevcut hesabın verisiyle değiştirilsin mi?`,
  popupStats: (folders, chats) => `${folders} klasör · ${chats} sohbet`
};

const EN_MESSAGES: Messages = {
  foldersTitle: 'Folders',
  newFolder: 'New folder',
  newSubfolder: 'New subfolder',
  searchPlaceholder: 'Search folders or chats...',
  searchToggle: 'Search folders',
  clearSearch: 'Clear search',
  hideRecentOn: 'Categorized chats hidden from Recent (show)',
  hideRecentOff: 'Hide categorized chats from Recent',
  selectModeToggle: 'Bulk select mode',
  selectModeExit: 'Exit selection mode',
  emptyFoldersHint: 'No folders yet. Click + to create one or drag chats here.',
  noSearchResults: 'No matching folders or chats.',
  recentUncategorizedTitle: 'Uncategorized',
  moveToFolder: 'Move to folder',
  removeFromFolder: 'Remove from folder',
  renameFolder: 'Rename',
  folderColor: 'Color',
  deleteFolder: 'Delete folder',
  folderMenu: 'Folder options',
  dropToUncategorize: 'Drop here to remove from folder',
  dropToRoot: 'Drop here to move to top level',
  createFolderModalTitle: 'New folder',
  createSubfolderModalTitle: 'New subfolder',
  renameFolderModalTitle: 'Rename folder',
  folderNameLabel: 'Folder name',
  folderNamePlaceholder: 'e.g. Work Projects',
  colorLabel: 'Color',
  cancel: 'Cancel',
  create: 'Create',
  save: 'Save',
  deleteConfirmTitle: 'Delete folder',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`${subfolderCount} subfolder${subfolderCount > 1 ? 's' : ''}`);
    if (chatCount > 0) parts.push(`${chatCount} chat link${chatCount > 1 ? 's' : ''}`);
    const extra = parts.length > 0 ? ` (${parts.join(' and ')})` : '';
    return `Delete folder "${folderName}"?${extra}`;
  },
  deleteConfirmReassure: 'Your actual Gemini chats are never deleted; they will simply return to Recent.',
  deleteConfirmAction: 'Delete folder',
  newFolderAndMove: 'New folder & move',
  noFoldersYet: 'No folders yet',
  currentFolderBadge: 'Current',
  undo: 'Undo',
  toastFolderDeleted: (name) => `Removed folder "${name}".`,
  toastMovedToFolder: (folderName) => `Moved to "${folderName}".`,
  toastRemovedFromFolder: 'Removed chat from folder.',
  toastBulkMoved: (count, folderName) => `Moved ${count} chats to "${folderName}".`,
  toastBulkRemoved: (count) => `Removed ${count} chats from folders.`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `Deleted ${deleted} chats from Gemini (${skipped} skipped).`
      : `Deleted ${deleted} ${deleted === 1 ? 'chat' : 'chats'} from Gemini.`,
  toastDeleteSelectorError: 'Could not locate Gemini delete menu; the UI may have changed.',
  openInNewTab: 'Open in new tab',
  selectChat: 'Select',
  deselectChat: 'Deselect',
  deleteFromGemini: 'Delete from Gemini',
  bulkMoveCount: (count) => `Move ${count} chats to folder`,
  bulkRemoveCount: (count) => `Remove ${count} chats from folder`,
  bulkDeleteCount: (count) => `Delete ${count} chats from Gemini`,
  clearSelection: 'Clear selection',
  selectedCount: (count) => `${count} selected`,
  selectAllVisible: 'Select all visible',
  deselectAll: 'Clear selection',
  selectChatsHint: 'Select chats',
  bulkMove: 'Move',
  bulkRemove: 'Remove',
  bulkDelete: 'Delete',
  deleteChatsConfirmTitle: 'Delete from Gemini',
  deleteSingleChatBody: (title) => `Permanently delete "${title}" from Google Gemini?`,
  deleteBulkChatsBody: (count) => `Permanently delete ${count} selected chats from Google Gemini?`,
  deleteChatsWarning: 'This permanently deletes these conversations from your Google Gemini account and cannot be undone.',
  deleteChatsNotLoadedNote: (count) =>
    `Note: ${count} selected chat(s) are not currently loaded in the sidebar list and may need scrolling into view to delete.`,
  deleteChatsConfirmAction: 'Delete permanently',
  deletingProgressTitle: 'Deleting chats',
  deletingProgressStatus: (done, total) => `Processing ${done} / ${total}...`,
  stopDeleting: 'Stop',
  untitledChat: 'Untitled chat',
  colorNames: {
    default: 'Default',
    blue: 'Blue',
    purple: 'Purple',
    teal: 'Teal',
    green: 'Green',
    amber: 'Amber',
    orange: 'Orange',
    red: 'Red',
    pink: 'Pink'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: 'Connected to active Gemini tab',
  popupOffline: 'No active Gemini tab (showing last account)',
  popupAccount: 'Account',
  popupHideRecentTitle: 'Hide from Recent',
  popupHideRecentDesc: 'Hide categorized chats from the Recent list below',
  popupStorageTitle: 'Storage & Sync',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: 'Local Fallback (Quota Full)',
  popupExport: 'Export JSON',
  popupImport: 'Import JSON',
  popupDiagnostics: 'Copy DOM Diagnostics',
  popupDiagnosticsCopied: 'Anonymized DOM diagnostics copied to clipboard.',
  popupDiagnosticsFailed: 'Open a Gemini tab to capture live DOM diagnostics.',
  popupExported: 'Backup JSON downloaded.',
  popupImported: (folders, chats) => `Imported ${folders} folders, ${chats} chats.`,
  popupImportError: 'Invalid backup JSON file.',
  popupImportConfirm: (folders, chats) =>
    `Replace current account data with ${folders} folders and ${chats} chats?`,
  popupStats: (folders, chats) => `${folders} folders · ${chats} chats`
};

export function detectLocale(docLang?: string | null): Locale {
  const lang = (docLang || (typeof navigator !== 'undefined' ? navigator.language : 'en')).toLowerCase();
  return lang.startsWith('tr') ? 'tr' : 'en';
}

export function getMessages(locale: Locale): Messages {
  return locale === 'tr' ? TR_MESSAGES : EN_MESSAGES;
}
