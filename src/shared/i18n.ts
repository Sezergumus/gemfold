import type { LanguagePreference, Locale } from './types';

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
  popupTabQuick: string;
  popupTabSettings: string;
  popupOpenGemini: string;
  popupCurrentChat: string;
  popupNoActiveChat: string;
  popupUncategorized: string;
  popupSearchChatsPlaceholder: string;
  popupNoSearchMatches: string;
  popupEmptyQuickHint: string;
  popupExpandAll: string;
  popupCollapseAll: string;
  popupExpandedAll: string;
  popupCollapsedAll: string;
  popupLanguageTitle: string;
  popupLanguageAuto: string;
  popupExportMd: string;
  popupExportedMd: string;
  popupImportModeTitle: string;
  popupImportMerge: string;
  popupImportReplace: string;
  popupImportedMerge: (folders: number, chats: number) => string;
  popupImportMergeConfirm: (folders: number, chats: number) => string;
  popupResetFolders: string;
  popupResetConfirm: string;
  popupResetDone: string;
}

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
  popupStats: (folders, chats) => `${folders} folders · ${chats} chats`,
  popupTabQuick: 'Quick Access',
  popupTabSettings: 'Settings & Backup',
  popupOpenGemini: 'Open Gemini',
  popupCurrentChat: 'Active chat',
  popupNoActiveChat: 'Open a conversation to assign a folder here.',
  popupUncategorized: 'Uncategorized (Recent)',
  popupSearchChatsPlaceholder: 'Search categorized chats...',
  popupNoSearchMatches: 'No matching chats.',
  popupEmptyQuickHint: 'Organize chats into folders in Gemini to jump to them here.',
  popupExpandAll: 'Expand all',
  popupCollapseAll: 'Collapse all',
  popupExpandedAll: 'Expanded all folders.',
  popupCollapsedAll: 'Collapsed all folders.',
  popupLanguageTitle: 'Language',
  popupLanguageAuto: 'Auto (Gemini)',
  popupExportMd: 'Export Markdown',
  popupExportedMd: 'Markdown list downloaded.',
  popupImportModeTitle: 'Import mode',
  popupImportMerge: 'Merge',
  popupImportReplace: 'Replace',
  popupImportedMerge: (folders, chats) => `Merged +${folders} folders, +${chats} chats.`,
  popupImportMergeConfirm: (folders, chats) =>
    `Merge backup (${folders} folders, ${chats} chats) into your current folders?`,
  popupResetFolders: 'Reset folders',
  popupResetConfirm: 'Clear all folders and links for this account? Your real Gemini chats will not be deleted.',
  popupResetDone: 'Folder organization cleared.'
};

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
  popupStats: (folders, chats) => `${folders} klasör · ${chats} sohbet`,
  popupTabQuick: 'Hızlı Erişim',
  popupTabSettings: 'Ayarlar & Yedek',
  popupOpenGemini: 'Gemini’yi Aç',
  popupCurrentChat: 'Aktif sohbet',
  popupNoActiveChat: 'Buradan klasör atamak için bir sohbet aç.',
  popupUncategorized: 'Klasörsüz (Son sohbetler)',
  popupSearchChatsPlaceholder: 'Klasörlü sohbetlerde ara...',
  popupNoSearchMatches: 'Eşleşen sohbet bulunamadı.',
  popupEmptyQuickHint: 'Buradan hızlıca ulaşmak için Gemini’de sohbetlerini klasörlere taşı.',
  popupExpandAll: 'Tümünü aç',
  popupCollapseAll: 'Tümünü daralt',
  popupExpandedAll: 'Tüm klasörler açıldı.',
  popupCollapsedAll: 'Tüm klasörler daraltıldı.',
  popupLanguageTitle: 'Dil',
  popupLanguageAuto: 'Otomatik (Gemini)',
  popupExportMd: 'Markdown Dışa Aktar',
  popupExportedMd: 'Markdown listesi indirildi.',
  popupImportModeTitle: 'İçe aktarma modu',
  popupImportMerge: 'Birleştir',
  popupImportReplace: 'Üzerine yaz',
  popupImportedMerge: (folders, chats) => `Birleştirildi: +${folders} klasör, +${chats} sohbet.`,
  popupImportMergeConfirm: (folders, chats) =>
    `Yedek (${folders} klasör, ${chats} sohbet) mevcut klasörlerinle birleştirilsin mi?`,
  popupResetFolders: 'Klasörleri sıfırla',
  popupResetConfirm: 'Bu hesaptaki tüm klasörler ve sohbet bağlantıları silinsin mi? Gerçek Gemini sohbetlerin silinmez.',
  popupResetDone: 'Klasör düzeni sıfırlandı.'
};

const ES_MESSAGES: Messages = {
  foldersTitle: 'Carpetas',
  newFolder: 'Nueva carpeta',
  newSubfolder: 'Nueva subcarpeta',
  searchPlaceholder: 'Buscar carpetas o chats...',
  searchToggle: 'Buscar carpetas',
  clearSearch: 'Limpiar búsqueda',
  hideRecentOn: 'Chats en carpetas ocultos de Recientes (mostrar)',
  hideRecentOff: 'Ocultar chats en carpetas de Recientes',
  selectModeToggle: 'Modo de selección múltiple',
  selectModeExit: 'Salir del modo de selección',
  emptyFoldersHint: 'Aún no hay carpetas. Pulsa + para crear una o arrastra chats aquí.',
  noSearchResults: 'No se encontraron carpetas ni chats.',
  recentUncategorizedTitle: 'Sin carpeta',
  moveToFolder: 'Mover a carpeta',
  removeFromFolder: 'Quitar de la carpeta',
  renameFolder: 'Renombrar',
  folderColor: 'Color',
  deleteFolder: 'Eliminar carpeta',
  folderMenu: 'Opciones de carpeta',
  dropToUncategorize: 'Suelta aquí para quitar de la carpeta',
  dropToRoot: 'Suelta aquí para mover al nivel superior',
  createFolderModalTitle: 'Nueva carpeta',
  createSubfolderModalTitle: 'Nueva subcarpeta',
  renameFolderModalTitle: 'Renombrar carpeta',
  folderNameLabel: 'Nombre de la carpeta',
  folderNamePlaceholder: 'p. ej. Proyectos de trabajo',
  colorLabel: 'Color',
  cancel: 'Cancelar',
  create: 'Crear',
  save: 'Guardar',
  deleteConfirmTitle: 'Eliminar carpeta',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`${subfolderCount} subcarpeta${subfolderCount > 1 ? 's' : ''}`);
    if (chatCount > 0) parts.push(`${chatCount} enlace${chatCount > 1 ? 's' : ''} de chat`);
    const extra = parts.length > 0 ? ` (${parts.join(' y ')})` : '';
    return `¿Eliminar la carpeta "${folderName}"?${extra}`;
  },
  deleteConfirmReassure: 'Tus chats reales de Gemini nunca se eliminan; volverán a la lista de Recientes.',
  deleteConfirmAction: 'Eliminar carpeta',
  newFolderAndMove: 'Nueva carpeta y mover',
  noFoldersYet: 'Aún no hay carpetas',
  currentFolderBadge: 'Actual',
  undo: 'Deshacer',
  toastFolderDeleted: (name) => `Carpeta "${name}" eliminada.`,
  toastMovedToFolder: (folderName) => `Movido a "${folderName}".`,
  toastRemovedFromFolder: 'Chat quitado de la carpeta.',
  toastBulkMoved: (count, folderName) => `${count} chats movidos a "${folderName}".`,
  toastBulkRemoved: (count) => `${count} chats quitados de las carpetas.`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `${deleted} chats eliminados de Gemini (${skipped} omitidos).`
      : `${deleted} ${deleted === 1 ? 'chat eliminado' : 'chats eliminados'} de Gemini.`,
  toastDeleteSelectorError: 'No se encontró el menú de eliminación de Gemini; la interfaz pudo cambiar.',
  openInNewTab: 'Abrir en nueva pestaña',
  selectChat: 'Seleccionar',
  deselectChat: 'Deseleccionar',
  deleteFromGemini: 'Eliminar de Gemini',
  bulkMoveCount: (count) => `Mover ${count} chats a carpeta`,
  bulkRemoveCount: (count) => `Quitar ${count} chats de carpeta`,
  bulkDeleteCount: (count) => `Eliminar ${count} chats de Gemini`,
  clearSelection: 'Limpiar selección',
  selectedCount: (count) => `${count} seleccionados`,
  selectAllVisible: 'Seleccionar visibles',
  deselectAll: 'Limpiar selección',
  selectChatsHint: 'Seleccionar chats',
  bulkMove: 'Mover',
  bulkRemove: 'Quitar',
  bulkDelete: 'Eliminar',
  deleteChatsConfirmTitle: 'Eliminar de Gemini',
  deleteSingleChatBody: (title) => `¿Eliminar permanentemente "${title}" de Google Gemini?`,
  deleteBulkChatsBody: (count) => `¿Eliminar permanentemente ${count} chats seleccionados de Google Gemini?`,
  deleteChatsWarning: 'Esta acción elimina permanentemente las conversaciones de tu cuenta de Google Gemini y no se puede deshacer.',
  deleteChatsNotLoadedNote: (count) =>
    `Nota: ${count} chat(s) seleccionado(s) no están cargados en la barra lateral y puede que requieran desplazarse para eliminarse.`,
  deleteChatsConfirmAction: 'Eliminar permanentemente',
  deletingProgressTitle: 'Eliminando chats',
  deletingProgressStatus: (done, total) => `Procesando ${done} / ${total}...`,
  stopDeleting: 'Detener',
  untitledChat: 'Chat sin título',
  colorNames: {
    default: 'Predeterminado',
    blue: 'Azul',
    purple: 'Morado',
    teal: 'Turquesa',
    green: 'Verde',
    amber: 'Ámbar',
    orange: 'Naranja',
    red: 'Rojo',
    pink: 'Rosa'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: 'Conectado a la pestaña activa de Gemini',
  popupOffline: 'Sin pestaña activa de Gemini (última cuenta)',
  popupAccount: 'Cuenta',
  popupHideRecentTitle: 'Ocultar de Recientes',
  popupHideRecentDesc: 'Oculta los chats en carpetas de la lista de Recientes',
  popupStorageTitle: 'Almacenamiento y sincronización',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: 'Respaldo local (cuota llena)',
  popupExport: 'Exportar JSON',
  popupImport: 'Importar JSON',
  popupDiagnostics: 'Copiar diagnóstico DOM',
  popupDiagnosticsCopied: 'Diagnóstico DOM anonimizado copiado al portapapeles.',
  popupDiagnosticsFailed: 'Abre una pestaña de Gemini para capturar el diagnóstico.',
  popupExported: 'Archivo JSON de respaldo descargado.',
  popupImported: (folders, chats) => `Importado: ${folders} carpetas, ${chats} chats.`,
  popupImportError: 'Archivo JSON de respaldo no válido.',
  popupImportConfirm: (folders, chats) =>
    `¿Reemplazar los datos de la cuenta actual con ${folders} carpetas y ${chats} chats?`,
  popupStats: (folders, chats) => `${folders} carpetas · ${chats} chats`,
  popupTabQuick: 'Acceso rápido',
  popupTabSettings: 'Ajustes y respaldo',
  popupOpenGemini: 'Abrir Gemini',
  popupCurrentChat: 'Chat activo',
  popupNoActiveChat: 'Abre una conversación para asignarla a una carpeta.',
  popupUncategorized: 'Sin carpeta (Recientes)',
  popupSearchChatsPlaceholder: 'Buscar chats organizados...',
  popupNoSearchMatches: 'No hay chats coincidentes.',
  popupEmptyQuickHint: 'Organiza chats en carpetas en Gemini para acceder aquí al instante.',
  popupExpandAll: 'Expandir todo',
  popupCollapseAll: 'Contraer todo',
  popupExpandedAll: 'Todas las carpetas expandidas.',
  popupCollapsedAll: 'Todas las carpetas contraídas.',
  popupLanguageTitle: 'Idioma',
  popupLanguageAuto: 'Automático (Gemini)',
  popupExportMd: 'Exportar Markdown',
  popupExportedMd: 'Lista Markdown descargada.',
  popupImportModeTitle: 'Modo de importación',
  popupImportMerge: 'Combinar',
  popupImportReplace: 'Reemplazar',
  popupImportedMerge: (folders, chats) => `Combinado: +${folders} carpetas, +${chats} chats.`,
  popupImportMergeConfirm: (folders, chats) =>
    `¿Combinar respaldo (${folders} carpetas, ${chats} chats) con tus carpetas actuales?`,
  popupResetFolders: 'Restablecer carpetas',
  popupResetConfirm: '¿Borrar todas las carpetas de esta cuenta? Tus chats reales de Gemini no se eliminarán.',
  popupResetDone: 'Organización de carpetas borrada.'
};

const PT_MESSAGES: Messages = {
  foldersTitle: 'Pastas',
  newFolder: 'Nova pasta',
  newSubfolder: 'Nova subpasta',
  searchPlaceholder: 'Buscar pastas ou conversas...',
  searchToggle: 'Buscar pastas',
  clearSearch: 'Limpar busca',
  hideRecentOn: 'Conversas em pastas ocultas de Recentes (mostrar)',
  hideRecentOff: 'Ocultar conversas em pastas de Recentes',
  selectModeToggle: 'Modo de seleção em massa',
  selectModeExit: 'Sair do modo de seleção',
  emptyFoldersHint: 'Nenhuma pasta ainda. Clique em + para criar ou arraste conversas aqui.',
  noSearchResults: 'Nenhuma pasta ou conversa encontrada.',
  recentUncategorizedTitle: 'Sem pasta',
  moveToFolder: 'Mover para pasta',
  removeFromFolder: 'Remover da pasta',
  renameFolder: 'Renomear',
  folderColor: 'Cor',
  deleteFolder: 'Excluir pasta',
  folderMenu: 'Opções da pasta',
  dropToUncategorize: 'Solte aqui para remover da pasta',
  dropToRoot: 'Solte aqui para mover ao nível superior',
  createFolderModalTitle: 'Nova pasta',
  createSubfolderModalTitle: 'Nova subpasta',
  renameFolderModalTitle: 'Renomear pasta',
  folderNameLabel: 'Nome da pasta',
  folderNamePlaceholder: 'ex.: Projetos de trabalho',
  colorLabel: 'Cor',
  cancel: 'Cancelar',
  create: 'Criar',
  save: 'Salvar',
  deleteConfirmTitle: 'Excluir pasta',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`${subfolderCount} subpasta${subfolderCount > 1 ? 's' : ''}`);
    if (chatCount > 0) parts.push(`${chatCount} conversa${chatCount > 1 ? 's' : ''}`);
    const extra = parts.length > 0 ? ` (${parts.join(' e ')})` : '';
    return `Excluir a pasta "${folderName}"?${extra}`;
  },
  deleteConfirmReassure: 'Suas conversas reais no Gemini nunca são excluídas; elas voltarão para Recentes.',
  deleteConfirmAction: 'Excluir pasta',
  newFolderAndMove: 'Nova pasta e mover',
  noFoldersYet: 'Nenhuma pasta ainda',
  currentFolderBadge: 'Atual',
  undo: 'Desfazer',
  toastFolderDeleted: (name) => `Pasta "${name}" removida.`,
  toastMovedToFolder: (folderName) => `Movido para "${folderName}".`,
  toastRemovedFromFolder: 'Conversa removida da pasta.',
  toastBulkMoved: (count, folderName) => `${count} conversas movidas para "${folderName}".`,
  toastBulkRemoved: (count) => `${count} conversas removidas das pastas.`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `${deleted} conversas excluídas do Gemini (${skipped} ignoradas).`
      : `${deleted} ${deleted === 1 ? 'conversa excluída' : 'conversas excluídas'} do Gemini.`,
  toastDeleteSelectorError: 'Não foi possível localizar o menu de exclusão do Gemini.',
  openInNewTab: 'Abrir em nova aba',
  selectChat: 'Selecionar',
  deselectChat: 'Desmarcar',
  deleteFromGemini: 'Excluir do Gemini',
  bulkMoveCount: (count) => `Mover ${count} conversas para pasta`,
  bulkRemoveCount: (count) => `Remover ${count} conversas da pasta`,
  bulkDeleteCount: (count) => `Excluir ${count} conversas do Gemini`,
  clearSelection: 'Limpar seleção',
  selectedCount: (count) => `${count} selecionados`,
  selectAllVisible: 'Selecionar visíveis',
  deselectAll: 'Limpar seleção',
  selectChatsHint: 'Selecionar conversas',
  bulkMove: 'Mover',
  bulkRemove: 'Remover',
  bulkDelete: 'Excluir',
  deleteChatsConfirmTitle: 'Excluir do Gemini',
  deleteSingleChatBody: (title) => `Excluir permanentemente "${title}" do Google Gemini?`,
  deleteBulkChatsBody: (count) => `Excluir permanentemente ${count} conversas selecionadas do Google Gemini?`,
  deleteChatsWarning: 'Isso exclui permanentemente essas conversas da sua conta do Google Gemini e não pode ser desfeito.',
  deleteChatsNotLoadedNote: (count) =>
    `Nota: ${count} conversa(s) selecionada(s) não estão carregadas na barra lateral e podem exigir rolagem para excluir.`,
  deleteChatsConfirmAction: 'Excluir permanentemente',
  deletingProgressTitle: 'Excluindo conversas',
  deletingProgressStatus: (done, total) => `Processando ${done} / ${total}...`,
  stopDeleting: 'Parar',
  untitledChat: 'Conversa sem título',
  colorNames: {
    default: 'Padrão',
    blue: 'Azul',
    purple: 'Roxo',
    teal: 'Turquesa',
    green: 'Verde',
    amber: 'Âmbar',
    orange: 'Laranja',
    red: 'Vermelho',
    pink: 'Rosa'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: 'Conectado à aba ativa do Gemini',
  popupOffline: 'Nenhuma aba ativa do Gemini (última conta)',
  popupAccount: 'Conta',
  popupHideRecentTitle: 'Ocultar de Recentes',
  popupHideRecentDesc: 'Oculta conversas em pastas da lista Recentes abaixo',
  popupStorageTitle: 'Armazenamento e sincronização',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: 'Backup local (cota cheia)',
  popupExport: 'Exportar JSON',
  popupImport: 'Importar JSON',
  popupDiagnostics: 'Copiar diagnóstico DOM',
  popupDiagnosticsCopied: 'Diagnóstico DOM anonimizado copiado.',
  popupDiagnosticsFailed: 'Abra uma aba do Gemini para capturar o diagnóstico.',
  popupExported: 'Backup JSON baixado.',
  popupImported: (folders, chats) => `Importado: ${folders} pastas, ${chats} conversas.`,
  popupImportError: 'Arquivo JSON de backup inválido.',
  popupImportConfirm: (folders, chats) =>
    `Substituir os dados da conta atual por ${folders} pastas e ${chats} conversas?`,
  popupStats: (folders, chats) => `${folders} pastas · ${chats} conversas`,
  popupTabQuick: 'Acesso rápido',
  popupTabSettings: 'Ajustes e backup',
  popupOpenGemini: 'Abrir Gemini',
  popupCurrentChat: 'Conversa ativa',
  popupNoActiveChat: 'Abra uma conversa para atribuir uma pasta aqui.',
  popupUncategorized: 'Sem pasta (Recentes)',
  popupSearchChatsPlaceholder: 'Buscar conversas em pastas...',
  popupNoSearchMatches: 'Nenhuma conversa correspondente.',
  popupEmptyQuickHint: 'Organize conversas em pastas no Gemini para acessá-las aqui.',
  popupExpandAll: 'Expandir tudo',
  popupCollapseAll: 'Recolher tudo',
  popupExpandedAll: 'Todas as pastas expandidas.',
  popupCollapsedAll: 'Todas as pastas recolhidas.',
  popupLanguageTitle: 'Idioma',
  popupLanguageAuto: 'Automático (Gemini)',
  popupExportMd: 'Exportar Markdown',
  popupExportedMd: 'Lista Markdown baixada.',
  popupImportModeTitle: 'Modo de importação',
  popupImportMerge: 'Mesclar',
  popupImportReplace: 'Substituir',
  popupImportedMerge: (folders, chats) => `Mesclado: +${folders} pastas, +${chats} conversas.`,
  popupImportMergeConfirm: (folders, chats) =>
    `Mesclar o backup (${folders} pastas, ${chats} conversas) às pastas atuais?`,
  popupResetFolders: 'Redefinir pastas',
  popupResetConfirm: 'Limpar todas as pastas desta conta? Suas conversas reais do Gemini não serão excluídas.',
  popupResetDone: 'Organização de pastas limpa.'
};

const DE_MESSAGES: Messages = {
  foldersTitle: 'Ordner',
  newFolder: 'Neuer Ordner',
  newSubfolder: 'Neuer Unterordner',
  searchPlaceholder: 'Ordner oder Chats suchen...',
  searchToggle: 'Ordner durchsuchen',
  clearSearch: 'Suche löschen',
  hideRecentOn: 'Einsortierte Chats in „Letzte“ ausgeblendet (anzeigen)',
  hideRecentOff: 'Einsortierte Chats in „Letzte“ ausblenden',
  selectModeToggle: 'Mehrfachauswahl',
  selectModeExit: 'Auswahlmodus beenden',
  emptyFoldersHint: 'Noch keine Ordner. Mit + erstellen oder Chats hierher ziehen.',
  noSearchResults: 'Keine passenden Ordner oder Chats.',
  recentUncategorizedTitle: 'Ohne Ordner',
  moveToFolder: 'In Ordner verschieben',
  removeFromFolder: 'Aus Ordner entfernen',
  renameFolder: 'Umbenennen',
  folderColor: 'Farbe',
  deleteFolder: 'Ordner löschen',
  folderMenu: 'Ordneroptionen',
  dropToUncategorize: 'Hier ablegen, um aus Ordner zu entfernen',
  dropToRoot: 'Hier ablegen, um auf oberste Ebene zu verschieben',
  createFolderModalTitle: 'Neuer Ordner',
  createSubfolderModalTitle: 'Neuer Unterordner',
  renameFolderModalTitle: 'Ordner umbenennen',
  folderNameLabel: 'Ordnername',
  folderNamePlaceholder: 'z. B. Arbeitsprojekte',
  colorLabel: 'Farbe',
  cancel: 'Abbrechen',
  create: 'Erstellen',
  save: 'Speichern',
  deleteConfirmTitle: 'Ordner löschen',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`${subfolderCount} Unterordner`);
    if (chatCount > 0) parts.push(`${chatCount} Chat-Verknüpfung${chatCount > 1 ? 'en' : ''}`);
    const extra = parts.length > 0 ? ` (${parts.join(' und ')})` : '';
    return `Ordner „${folderName}“ löschen?${extra}`;
  },
  deleteConfirmReassure: 'Deine eigentlichen Gemini-Chats werden nie gelöscht; sie erscheinen wieder unter „Letzte“.',
  deleteConfirmAction: 'Ordner löschen',
  newFolderAndMove: 'Neuer Ordner & verschieben',
  noFoldersYet: 'Noch keine Ordner',
  currentFolderBadge: 'Aktuell',
  undo: 'Rückgängig',
  toastFolderDeleted: (name) => `Ordner „${name}“ entfernt.`,
  toastMovedToFolder: (folderName) => `Nach „${folderName}“ verschoben.`,
  toastRemovedFromFolder: 'Chat aus Ordner entfernt.',
  toastBulkMoved: (count, folderName) => `${count} Chats nach „${folderName}“ verschoben.`,
  toastBulkRemoved: (count) => `${count} Chats aus Ordnern entfernt.`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `${deleted} Chats aus Gemini gelöscht (${skipped} übersprungen).`
      : `${deleted} ${deleted === 1 ? 'Chat' : 'Chats'} aus Gemini gelöscht.`,
  toastDeleteSelectorError: 'Gemini-Löschmenü nicht gefunden; Oberfläche hat sich evtl. geändert.',
  openInNewTab: 'In neuem Tab öffnen',
  selectChat: 'Auswählen',
  deselectChat: 'Abwählen',
  deleteFromGemini: 'Aus Gemini löschen',
  bulkMoveCount: (count) => `${count} Chats in Ordner verschieben`,
  bulkRemoveCount: (count) => `${count} Chats aus Ordner entfernen`,
  bulkDeleteCount: (count) => `${count} Chats aus Gemini löschen`,
  clearSelection: 'Auswahl aufheben',
  selectedCount: (count) => `${count} ausgewählt`,
  selectAllVisible: 'Alle sichtbaren auswählen',
  deselectAll: 'Auswahl aufheben',
  selectChatsHint: 'Chats auswählen',
  bulkMove: 'Verschieben',
  bulkRemove: 'Entfernen',
  bulkDelete: 'Löschen',
  deleteChatsConfirmTitle: 'Aus Gemini löschen',
  deleteSingleChatBody: (title) => `„${title}“ dauerhaft aus Google Gemini löschen?`,
  deleteBulkChatsBody: (count) => `${count} ausgewählte Chats dauerhaft aus Google Gemini löschen?`,
  deleteChatsWarning: 'Diese Unterhaltungen werden dauerhaft aus deinem Google-Gemini-Konto gelöscht und können nicht wiederhergestellt werden.',
  deleteChatsNotLoadedNote: (count) =>
    `Hinweis: ${count} ausgewählte(r) Chat(s) sind aktuell nicht in der Seitenleiste geladen und müssen zum Löschen evtl. erst gescrollt werden.`,
  deleteChatsConfirmAction: 'Dauerhaft löschen',
  deletingProgressTitle: 'Chats werden gelöscht',
  deletingProgressStatus: (done, total) => `Verarbeite ${done} / ${total}...`,
  stopDeleting: 'Stopp',
  untitledChat: 'Unbenannter Chat',
  colorNames: {
    default: 'Standard',
    blue: 'Blau',
    purple: 'Lila',
    teal: 'Türkis',
    green: 'Grün',
    amber: 'Bernstein',
    orange: 'Orange',
    red: 'Rot',
    pink: 'Pink'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: 'Mit aktivem Gemini-Tab verbunden',
  popupOffline: 'Kein aktiver Gemini-Tab (letztes Konto)',
  popupAccount: 'Konto',
  popupHideRecentTitle: 'In „Letzte“ ausblenden',
  popupHideRecentDesc: 'Blendet einsortierte Chats in der Liste unten aus',
  popupStorageTitle: 'Speicher & Synchronisierung',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: 'Lokales Backup (Limit erreicht)',
  popupExport: 'JSON exportieren',
  popupImport: 'JSON importieren',
  popupDiagnostics: 'DOM-Diagnose kopieren',
  popupDiagnosticsCopied: 'Anonymisierte DOM-Diagnose in Zwischenablage kopiert.',
  popupDiagnosticsFailed: 'Öffne einen Gemini-Tab für die Live-Diagnose.',
  popupExported: 'Backup-JSON heruntergeladen.',
  popupImported: (folders, chats) => `Importiert: ${folders} Ordner, ${chats} Chats.`,
  popupImportError: 'Ungültige Backup-JSON-Datei.',
  popupImportConfirm: (folders, chats) =>
    `Aktuelle Kontodaten durch ${folders} Ordner und ${chats} Chats ersetzen?`,
  popupStats: (folders, chats) => `${folders} Ordner · ${chats} Chats`,
  popupTabQuick: 'Schnellzugriff',
  popupTabSettings: 'Einstellungen & Backup',
  popupOpenGemini: 'Gemini öffnen',
  popupCurrentChat: 'Aktiver Chat',
  popupNoActiveChat: 'Öffne einen Chat, um ihn hier zuzuordnen.',
  popupUncategorized: 'Ohne Ordner (Letzte)',
  popupSearchChatsPlaceholder: 'Sortierte Chats suchen...',
  popupNoSearchMatches: 'Keine passenden Chats.',
  popupEmptyQuickHint: 'Sortiere Chats in Gemini in Ordner, um hier direkt darauf zuzugreifen.',
  popupExpandAll: 'Alle ausklappen',
  popupCollapseAll: 'Alle einklappen',
  popupExpandedAll: 'Alle Ordner ausgeklappt.',
  popupCollapsedAll: 'Alle Ordner eingeklappt.',
  popupLanguageTitle: 'Sprache',
  popupLanguageAuto: 'Automatisch (Gemini)',
  popupExportMd: 'Markdown exportieren',
  popupExportedMd: 'Markdown-Liste heruntergeladen.',
  popupImportModeTitle: 'Importmodus',
  popupImportMerge: 'Zusammenführen',
  popupImportReplace: 'Ersetzen',
  popupImportedMerge: (folders, chats) => `Zusammengeführt: +${folders} Ordner, +${chats} Chats.`,
  popupImportMergeConfirm: (folders, chats) =>
    `Backup (${folders} Ordner, ${chats} Chats) mit deinen aktuellen Ordnern zusammenführen?`,
  popupResetFolders: 'Ordner zurücksetzen',
  popupResetConfirm: 'Alle Ordner dieses Kontos löschen? Deine echten Gemini-Chats bleiben erhalten.',
  popupResetDone: 'Ordnerstruktur zurückgesetzt.'
};

const FR_MESSAGES: Messages = {
  foldersTitle: 'Dossiers',
  newFolder: 'Nouveau dossier',
  newSubfolder: 'Nouveau sous-dossier',
  searchPlaceholder: 'Rechercher dossiers ou discussions...',
  searchToggle: 'Rechercher dans les dossiers',
  clearSearch: 'Effacer la recherche',
  hideRecentOn: 'Discussions classées masquées dans Récents (afficher)',
  hideRecentOff: 'Masquer les discussions classées dans Récents',
  selectModeToggle: 'Mode sélection multiple',
  selectModeExit: 'Quitter le mode sélection',
  emptyFoldersHint: 'Aucun dossier. Cliquez sur + pour en créer un ou glissez des discussions ici.',
  noSearchResults: 'Aucun dossier ou discussion correspondant.',
  recentUncategorizedTitle: 'Non classées',
  moveToFolder: 'Déplacer vers un dossier',
  removeFromFolder: 'Retirer du dossier',
  renameFolder: 'Renommer',
  folderColor: 'Couleur',
  deleteFolder: 'Supprimer le dossier',
  folderMenu: 'Options du dossier',
  dropToUncategorize: 'Déposer ici pour retirer du dossier',
  dropToRoot: 'Déposer ici pour placer au premier niveau',
  createFolderModalTitle: 'Nouveau dossier',
  createSubfolderModalTitle: 'Nouveau sous-dossier',
  renameFolderModalTitle: 'Renommer le dossier',
  folderNameLabel: 'Nom du dossier',
  folderNamePlaceholder: 'ex. Projets pro',
  colorLabel: 'Couleur',
  cancel: 'Annuler',
  create: 'Créer',
  save: 'Enregistrer',
  deleteConfirmTitle: 'Supprimer le dossier',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`${subfolderCount} sous-dossier${subfolderCount > 1 ? 's' : ''}`);
    if (chatCount > 0) parts.push(`${chatCount} discussion${chatCount > 1 ? 's' : ''}`);
    const extra = parts.length > 0 ? ` (${parts.join(' et ')})` : '';
    return `Supprimer le dossier « ${folderName} » ?${extra}`;
  },
  deleteConfirmReassure: 'Vos vraies discussions Gemini ne sont jamais supprimées ; elles reviendront dans Récents.',
  deleteConfirmAction: 'Supprimer le dossier',
  newFolderAndMove: 'Nouveau dossier et déplacer',
  noFoldersYet: 'Aucun dossier pour l’instant',
  currentFolderBadge: 'Actuel',
  undo: 'Annuler',
  toastFolderDeleted: (name) => `Dossier « ${name} » supprimé.`,
  toastMovedToFolder: (folderName) => `Déplacé vers « ${folderName} ».`,
  toastRemovedFromFolder: 'Discussion retirée du dossier.',
  toastBulkMoved: (count, folderName) => `${count} discussions déplacées vers « ${folderName} ».`,
  toastBulkRemoved: (count) => `${count} discussions retirées des dossiers.`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `${deleted} discussions supprimées de Gemini (${skipped} ignorées).`
      : `${deleted} ${deleted === 1 ? 'discussion supprimée' : 'discussions supprimées'} de Gemini.`,
  toastDeleteSelectorError: 'Menu de suppression Gemini introuvable ; l’interface a peut-être changé.',
  openInNewTab: 'Ouvrir dans un nouvel onglet',
  selectChat: 'Sélectionner',
  deselectChat: 'Désélectionner',
  deleteFromGemini: 'Supprimer de Gemini',
  bulkMoveCount: (count) => `Déplacer ${count} discussions`,
  bulkRemoveCount: (count) => `Retirer ${count} discussions du dossier`,
  bulkDeleteCount: (count) => `Supprimer ${count} discussions de Gemini`,
  clearSelection: 'Effacer la sélection',
  selectedCount: (count) => `${count} sélectionné(s)`,
  selectAllVisible: 'Tout sélectionner',
  deselectAll: 'Tout désélectionner',
  selectChatsHint: 'Sélectionner',
  bulkMove: 'Déplacer',
  bulkRemove: 'Retirer',
  bulkDelete: 'Supprimer',
  deleteChatsConfirmTitle: 'Supprimer de Gemini',
  deleteSingleChatBody: (title) => `Supprimer définitivement « ${title} » de Google Gemini ?`,
  deleteBulkChatsBody: (count) => `Supprimer définitivement ${count} discussions sélectionnées de Google Gemini ?`,
  deleteChatsWarning: 'Cette action supprime définitivement ces conversations de votre compte Google Gemini et est irréversible.',
  deleteChatsNotLoadedNote: (count) =>
    `Note : ${count} discussion(s) sélectionnée(s) ne sont pas chargées dans la barre latérale et peuvent nécessiter un défilement.`,
  deleteChatsConfirmAction: 'Supprimer définitivement',
  deletingProgressTitle: 'Suppression en cours',
  deletingProgressStatus: (done, total) => `Traitement ${done} / ${total}...`,
  stopDeleting: 'Arrêter',
  untitledChat: 'Discussion sans titre',
  colorNames: {
    default: 'Par défaut',
    blue: 'Bleu',
    purple: 'Violet',
    teal: 'Turquoise',
    green: 'Vert',
    amber: 'Ambre',
    orange: 'Orange',
    red: 'Rouge',
    pink: 'Rose'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: 'Connecté à l’onglet Gemini actif',
  popupOffline: 'Aucun onglet Gemini actif (dernier compte)',
  popupAccount: 'Compte',
  popupHideRecentTitle: 'Masquer de Récents',
  popupHideRecentDesc: 'Masque les discussions classées de la liste Récents',
  popupStorageTitle: 'Stockage et synchronisation',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: 'Sauvegarde locale (quota plein)',
  popupExport: 'Exporter JSON',
  popupImport: 'Importer JSON',
  popupDiagnostics: 'Copier le diagnostic DOM',
  popupDiagnosticsCopied: 'Diagnostic DOM anonymisé copié dans le presse-papiers.',
  popupDiagnosticsFailed: 'Ouvrez un onglet Gemini pour capturer le diagnostic.',
  popupExported: 'Sauvegarde JSON téléchargée.',
  popupImported: (folders, chats) => `Importé : ${folders} dossiers, ${chats} discussions.`,
  popupImportError: 'Fichier JSON de sauvegarde invalide.',
  popupImportConfirm: (folders, chats) =>
    `Remplacer les données du compte actuel par ${folders} dossiers et ${chats} discussions ?`,
  popupStats: (folders, chats) => `${folders} dossiers · ${chats} discussions`,
  popupTabQuick: 'Accès rapide',
  popupTabSettings: 'Paramètres et sauvegarde',
  popupOpenGemini: 'Ouvrir Gemini',
  popupCurrentChat: 'Discussion active',
  popupNoActiveChat: 'Ouvrez une discussion pour l’assigner à un dossier.',
  popupUncategorized: 'Non classée (Récents)',
  popupSearchChatsPlaceholder: 'Rechercher dans vos dossiers...',
  popupNoSearchMatches: 'Aucune discussion correspondante.',
  popupEmptyQuickHint: 'Classez des discussions dans Gemini pour y accéder rapidement ici.',
  popupExpandAll: 'Tout déplier',
  popupCollapseAll: 'Tout replier',
  popupExpandedAll: 'Tous les dossiers dépliés.',
  popupCollapsedAll: 'Tous les dossiers repliés.',
  popupLanguageTitle: 'Langue',
  popupLanguageAuto: 'Automatique (Gemini)',
  popupExportMd: 'Exporter Markdown',
  popupExportedMd: 'Liste Markdown téléchargée.',
  popupImportModeTitle: 'Mode d’importation',
  popupImportMerge: 'Fusionner',
  popupImportReplace: 'Remplacer',
  popupImportedMerge: (folders, chats) => `Fusionné : +${folders} dossiers, +${chats} discussions.`,
  popupImportMergeConfirm: (folders, chats) =>
    `Fusionner la sauvegarde (${folders} dossiers, ${chats} discussions) avec vos dossiers actuels ?`,
  popupResetFolders: 'Réinitialiser les dossiers',
  popupResetConfirm: 'Effacer tous les dossiers de ce compte ? Vos vraies discussions Gemini ne seront pas supprimées.',
  popupResetDone: 'Organisation des dossiers réinitialisée.'
};

const JA_MESSAGES: Messages = {
  foldersTitle: 'フォルダー',
  newFolder: '新しいフォルダー',
  newSubfolder: '新しいサブフォルダー',
  searchPlaceholder: 'フォルダーやチャットを検索...',
  searchToggle: 'フォルダーを検索',
  clearSearch: '検索をクリア',
  hideRecentOn: '整理済みチャットを「最近」から非表示中（表示する）',
  hideRecentOff: '整理済みチャットを「最近」から隠す',
  selectModeToggle: '一括選択モード',
  selectModeExit: '選択モードを終了',
  emptyFoldersHint: 'フォルダーがありません。+ で作成するかチャットをドラッグしてください。',
  noSearchResults: '一致するフォルダーまたはチャットがありません。',
  recentUncategorizedTitle: '未整理',
  moveToFolder: 'フォルダーに移動',
  removeFromFolder: 'フォルダーから外す',
  renameFolder: '名前を変更',
  folderColor: '色',
  deleteFolder: 'フォルダーを削除',
  folderMenu: 'フォルダーオプション',
  dropToUncategorize: 'ここにドロップしてフォルダーから外す',
  dropToRoot: 'ここにドロップして最上位に移動',
  createFolderModalTitle: '新しいフォルダー',
  createSubfolderModalTitle: '新しいサブフォルダー',
  renameFolderModalTitle: 'フォルダー名を変更',
  folderNameLabel: 'フォルダー名',
  folderNamePlaceholder: '例: 仕事プロジェクト',
  colorLabel: '色',
  cancel: 'キャンセル',
  create: '作成',
  save: '保存',
  deleteConfirmTitle: 'フォルダーを削除',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`サブフォルダー ${subfolderCount}件`);
    if (chatCount > 0) parts.push(`チャット参照 ${chatCount}件`);
    const extra = parts.length > 0 ? `（${parts.join('・')}）` : '';
    return `フォルダー「${folderName}」を削除しますか？${extra}`;
  },
  deleteConfirmReassure: 'Gemini上の実際のチャットは削除されません。すべて「最近」に戻ります。',
  deleteConfirmAction: 'フォルダーを削除',
  newFolderAndMove: '新規フォルダーを作成して移動',
  noFoldersYet: 'フォルダーがありません',
  currentFolderBadge: '現在',
  undo: '元に戻す',
  toastFolderDeleted: (name) => `フォルダー「${name}」を削除しました。`,
  toastMovedToFolder: (folderName) => `「${folderName}」に移動しました。`,
  toastRemovedFromFolder: 'チャットをフォルダーから外しました。',
  toastBulkMoved: (count, folderName) => `${count}件のチャットを「${folderName}」に移動しました。`,
  toastBulkRemoved: (count) => `${count}件のチャットをフォルダーから外しました。`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `${deleted}件のチャットをGeminiから削除しました（${skipped}件スキップ）。`
      : `${deleted}件のチャットをGeminiから削除しました。`,
  toastDeleteSelectorError: 'Geminiの削除メニューが見つかりませんでした。UIが変更された可能性があります。',
  openInNewTab: '新しいタブで開く',
  selectChat: '選択',
  deselectChat: '選択解除',
  deleteFromGemini: 'Geminiから完全に削除',
  bulkMoveCount: (count) => `${count}件をフォルダーに移動`,
  bulkRemoveCount: (count) => `${count}件をフォルダーから外す`,
  bulkDeleteCount: (count) => `${count}件をGeminiから削除`,
  clearSelection: '選択をクリア',
  selectedCount: (count) => `${count}件選択`,
  selectAllVisible: '表示中をすべて選択',
  deselectAll: '選択をクリア',
  selectChatsHint: 'チャットを選択',
  bulkMove: '移動',
  bulkRemove: '外す',
  bulkDelete: '削除',
  deleteChatsConfirmTitle: 'Geminiから削除',
  deleteSingleChatBody: (title) => `「${title}」をGoogle Geminiから完全に削除しますか？`,
  deleteBulkChatsBody: (count) => `選択した${count}件のチャットをGoogle Geminiから完全に削除しますか？`,
  deleteChatsWarning: 'Google Geminiアカウントから会話が完全に削除され、元に戻せません。',
  deleteChatsNotLoadedNote: (count) =>
    `注意: ${count}件のチャットは現在サイドバーに読み込まれていません。削除するには下にスクロールする必要があります。`,
  deleteChatsConfirmAction: '完全に削除',
  deletingProgressTitle: 'チャットを削除中',
  deletingProgressStatus: (done, total) => `${done} / ${total} 件を処理中...`,
  stopDeleting: '停止',
  untitledChat: '無題のチャット',
  colorNames: {
    default: 'デフォルト',
    blue: 'ブルー',
    purple: 'パープル',
    teal: 'ティール',
    green: 'グリーン',
    amber: 'アンバー',
    orange: 'オレンジ',
    red: 'レッド',
    pink: 'ピンク'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: 'アクティブなGeminiタブに接続中',
  popupOffline: 'Geminiタブが見つかりません（前回のアカウント）',
  popupAccount: 'アカウント',
  popupHideRecentTitle: '「最近」から隠す',
  popupHideRecentDesc: 'フォルダー分けしたチャットを下のリストから非表示にします',
  popupStorageTitle: 'ストレージと同期',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: 'ローカル保存（容量上限）',
  popupExport: 'JSON書き出し',
  popupImport: 'JSON読み込み',
  popupDiagnostics: 'DOM診断をコピー',
  popupDiagnosticsCopied: '匿名化されたDOM診断をコピーしました。',
  popupDiagnosticsFailed: 'ライブ診断にはGeminiタブを開いてください。',
  popupExported: 'バックアップJSONをダウンロードしました。',
  popupImported: (folders, chats) => `読み込み完了: フォルダー ${folders}件・チャット ${chats}件`,
  popupImportError: '無効なバックアップJSONファイルです。',
  popupImportConfirm: (folders, chats) =>
    `現在のアカウントデータをフォルダー ${folders}件・チャット ${chats}件で置き換えますか？`,
  popupStats: (folders, chats) => `フォルダー ${folders} · チャット ${chats}`,
  popupTabQuick: 'クイックアクセス',
  popupTabSettings: '設定・バックアップ',
  popupOpenGemini: 'Geminiを開く',
  popupCurrentChat: '現在のチャット',
  popupNoActiveChat: 'チャットを開くとここからフォルダーを指定できます。',
  popupUncategorized: '未整理（最近）',
  popupSearchChatsPlaceholder: '整理済みチャットを検索...',
  popupNoSearchMatches: '一致するチャットがありません。',
  popupEmptyQuickHint: 'Geminiでチャットをフォルダーに整理すると、ここからすぐ開けます。',
  popupExpandAll: 'すべて展開',
  popupCollapseAll: 'すべて折りたたむ',
  popupExpandedAll: 'すべてのフォルダーを展開しました。',
  popupCollapsedAll: 'すべてのフォルダーを折りたたみました。',
  popupLanguageTitle: '言語',
  popupLanguageAuto: '自動（Gemini）',
  popupExportMd: 'Markdown書き出し',
  popupExportedMd: 'Markdownリストをダウンロードしました。',
  popupImportModeTitle: '読み込みモード',
  popupImportMerge: '統合',
  popupImportReplace: '置き換え',
  popupImportedMerge: (folders, chats) => `統合完了: +${folders} フォルダー・+${chats} チャット`,
  popupImportMergeConfirm: (folders, chats) =>
    `バックアップ（フォルダー ${folders}件・チャット ${chats}件）を現在のフォルダーに統合しますか？`,
  popupResetFolders: 'フォルダーをリセット',
  popupResetConfirm: 'このアカウントのフォルダー整理をすべて消去しますか？Geminiの実際のチャットは削除されません。',
  popupResetDone: 'フォルダー整理をリセットしました。'
};

const KO_MESSAGES: Messages = {
  foldersTitle: '폴더',
  newFolder: '새 폴더',
  newSubfolder: '새 하위 폴더',
  searchPlaceholder: '폴더 또는 채팅 검색...',
  searchToggle: '폴더 검색',
  clearSearch: '검색 지우기',
  hideRecentOn: '폴더에 넣은 채팅을 최근 목록에서 숨김 (표시)',
  hideRecentOff: '폴더에 넣은 채팅을 최근 목록에서 숨기기',
  selectModeToggle: '일괄 선택 모드',
  selectModeExit: '선택 모드 종료',
  emptyFoldersHint: '폴더가 없습니다. +를 눌러 만들거나 채팅을 여기로 드래그하세요.',
  noSearchResults: '일치하는 폴더나 채팅이 없습니다.',
  recentUncategorizedTitle: '미분류',
  moveToFolder: '폴더로 이동',
  removeFromFolder: '폴더에서 제거',
  renameFolder: '이름 바꾸기',
  folderColor: '색상',
  deleteFolder: '폴더 삭제',
  folderMenu: '폴더 옵션',
  dropToUncategorize: '여기에 놓아 폴더에서 제거',
  dropToRoot: '여기에 놓아 최상위로 이동',
  createFolderModalTitle: '새 폴더',
  createSubfolderModalTitle: '새 하위 폴더',
  renameFolderModalTitle: '폴더 이름 바꾸기',
  folderNameLabel: '폴더 이름',
  folderNamePlaceholder: '예: 업무 프로젝트',
  colorLabel: '색상',
  cancel: '취소',
  create: '만들기',
  save: '저장',
  deleteConfirmTitle: '폴더 삭제',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`하위 폴더 ${subfolderCount}개`);
    if (chatCount > 0) parts.push(`채팅 연결 ${chatCount}개`);
    const extra = parts.length > 0 ? ` (${parts.join(', ')})` : '';
    return `"${folderName}" 폴더를 삭제할까요?${extra}`;
  },
  deleteConfirmReassure: 'Gemini의 실제 채팅은 삭제되지 않으며 모두 최근 목록으로 돌아갑니다.',
  deleteConfirmAction: '폴더 삭제',
  newFolderAndMove: '새 폴더 만들고 이동',
  noFoldersYet: '폴더가 없습니다',
  currentFolderBadge: '현재',
  undo: '실행 취소',
  toastFolderDeleted: (name) => `"${name}" 폴더를 삭제했습니다.`,
  toastMovedToFolder: (folderName) => `"${folderName}" 폴더로 이동했습니다.`,
  toastRemovedFromFolder: '채팅을 폴더에서 제거했습니다.',
  toastBulkMoved: (count, folderName) => `채팅 ${count}개를 "${folderName}" 폴더로 이동했습니다.`,
  toastBulkRemoved: (count) => `채팅 ${count}개를 폴더에서 제거했습니다.`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `Gemini에서 채팅 ${deleted}개를 삭제했습니다 (${skipped}개 건너뜀).`
      : `Gemini에서 채팅 ${deleted}개를 삭제했습니다.`,
  toastDeleteSelectorError: 'Gemini 삭제 메뉴를 찾지 못했습니다. UI가 변경되었을 수 있습니다.',
  openInNewTab: '새 탭에서 열기',
  selectChat: '선택',
  deselectChat: '선택 해제',
  deleteFromGemini: 'Gemini에서 영구 삭제',
  bulkMoveCount: (count) => `채팅 ${count}개 폴더로 이동`,
  bulkRemoveCount: (count) => `채팅 ${count}개 폴더에서 제거`,
  bulkDeleteCount: (count) => `채팅 ${count}개 Gemini에서 삭제`,
  clearSelection: '선택 해제',
  selectedCount: (count) => `${count}개 선택됨`,
  selectAllVisible: '표시된 항목 모두 선택',
  deselectAll: '선택 해제',
  selectChatsHint: '채팅 선택',
  bulkMove: '이동',
  bulkRemove: '제거',
  bulkDelete: '삭제',
  deleteChatsConfirmTitle: 'Gemini에서 삭제',
  deleteSingleChatBody: (title) => `"${title}" 채팅을 Google Gemini에서 영구적으로 삭제할까요?`,
  deleteBulkChatsBody: (count) => `선택한 채팅 ${count}개를 Google Gemini에서 영구적으로 삭제할까요?`,
  deleteChatsWarning: '이 작업은 Google Gemini 계정에서 대화를 영구 삭제하며 되돌릴 수 없습니다.',
  deleteChatsNotLoadedNote: (count) =>
    `참고: 선택한 채팅 ${count}개가 사이드바 목록에 아직 로드되지 않았습니다. 삭제하려면 스크롤해 불러와야 할 수 있습니다.`,
  deleteChatsConfirmAction: '영구 삭제',
  deletingProgressTitle: '채팅 삭제 중',
  deletingProgressStatus: (done, total) => `${done} / ${total} 처리 중...`,
  stopDeleting: '중지',
  untitledChat: '제목 없는 채팅',
  colorNames: {
    default: '기본값',
    blue: '파랑',
    purple: '보라',
    teal: '청록',
    green: '초록',
    amber: '황색',
    orange: '주황',
    red: '빨강',
    pink: '분홍'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: '활성 Gemini 탭에 연결됨',
  popupOffline: '활성 Gemini 탭 없음 (마지막 계정 표시)',
  popupAccount: '계정',
  popupHideRecentTitle: '최근 목록에서 숨기기',
  popupHideRecentDesc: '폴더에 넣은 채팅을 아래 최근 목록에서 숨깁니다',
  popupStorageTitle: '저장소 및 동기화',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: '로컬 백업 (용량 초과)',
  popupExport: 'JSON 내보내기',
  popupImport: 'JSON 가져오기',
  popupDiagnostics: 'DOM 진단 복사',
  popupDiagnosticsCopied: '익명화된 DOM 진단을 클립보드에 복사했습니다.',
  popupDiagnosticsFailed: '실시간 진단을 위해 Gemini 탭을 여세요.',
  popupExported: '백업 JSON을 다운로드했습니다.',
  popupImported: (folders, chats) => `가져옴: 폴더 ${folders}개, 채팅 ${chats}개.`,
  popupImportError: '유효하지 않은 백업 JSON 파일입니다.',
  popupImportConfirm: (folders, chats) =>
    `현재 계정 데이터를 폴더 ${folders}개, 채팅 ${chats}개로 덮어쓸까요?`,
  popupStats: (folders, chats) => `폴더 ${folders} · 채팅 ${chats}`,
  popupTabQuick: '빠른 실행',
  popupTabSettings: '설정 및 백업',
  popupOpenGemini: 'Gemini 열기',
  popupCurrentChat: '현재 채팅',
  popupNoActiveChat: '채팅을 열면 여기서 바로 폴더를 지정할 수 있습니다.',
  popupUncategorized: '미분류 (최근 목록)',
  popupSearchChatsPlaceholder: '분류된 채팅 검색...',
  popupNoSearchMatches: '일치하는 채팅이 없습니다.',
  popupEmptyQuickHint: 'Gemini에서 채팅을 폴더로 정리하면 여기서 바로 열 수 있습니다.',
  popupExpandAll: '모두 펼치기',
  popupCollapseAll: '모두 접기',
  popupExpandedAll: '모든 폴더를 펼쳤습니다.',
  popupCollapsedAll: '모든 폴더를 접었습니다.',
  popupLanguageTitle: '언어',
  popupLanguageAuto: '자동 (Gemini)',
  popupExportMd: 'Markdown 내보내기',
  popupExportedMd: 'Markdown 목록을 다운로드했습니다.',
  popupImportModeTitle: '가져오기 방식',
  popupImportMerge: '병합',
  popupImportReplace: '덮어쓰기',
  popupImportedMerge: (folders, chats) => `병합 완료: +${folders} 폴더, +${chats} 채팅.`,
  popupImportMergeConfirm: (folders, chats) =>
    `백업(폴더 ${folders}개, 채팅 ${chats}개)을 현재 폴더에 병합할까요?`,
  popupResetFolders: '폴더 초기화',
  popupResetConfirm: '이 계정의 모든 폴더 구성을 지울까요? 실제 Gemini 채팅은 삭제되지 않습니다.',
  popupResetDone: '폴더 구성이 초기화되었습니다.'
};

const ZH_MESSAGES: Messages = {
  foldersTitle: '文件夹',
  newFolder: '新建文件夹',
  newSubfolder: '新建子文件夹',
  searchPlaceholder: '搜索文件夹或对话...',
  searchToggle: '搜索文件夹',
  clearSearch: '清除搜索',
  hideRecentOn: '已在“最近”中隐藏已分类对话（点击显示）',
  hideRecentOff: '在“最近”中隐藏已分类对话',
  selectModeToggle: '批量选择模式',
  selectModeExit: '退出选择模式',
  emptyFoldersHint: '暂无文件夹。点击 + 新建，或将对话拖拽到此处。',
  noSearchResults: '未找到匹配的文件夹或对话。',
  recentUncategorizedTitle: '未分类',
  moveToFolder: '移动到文件夹',
  removeFromFolder: '从文件夹移除',
  renameFolder: '重命名',
  folderColor: '颜色',
  deleteFolder: '删除文件夹',
  folderMenu: '文件夹选项',
  dropToUncategorize: '拖放到此处以移出文件夹',
  dropToRoot: '拖放到此处以移至顶层',
  createFolderModalTitle: '新建文件夹',
  createSubfolderModalTitle: '新建子文件夹',
  renameFolderModalTitle: '重命名文件夹',
  folderNameLabel: '文件夹名称',
  folderNamePlaceholder: '例如：工作项目',
  colorLabel: '颜色',
  cancel: '取消',
  create: '创建',
  save: '保存',
  deleteConfirmTitle: '删除文件夹',
  deleteConfirmBody: (folderName, subfolderCount, chatCount) => {
    const parts: string[] = [];
    if (subfolderCount > 0) parts.push(`${subfolderCount} 个子文件夹`);
    if (chatCount > 0) parts.push(`${chatCount} 个对话关联`);
    const extra = parts.length > 0 ? `（包含 ${parts.join('和 ')}）` : '';
    return `确定删除文件夹“${folderName}”吗？${extra}`;
  },
  deleteConfirmReassure: 'Gemini 中的实际对话不会被删除，它们会重新回到“最近”列表中。',
  deleteConfirmAction: '删除文件夹',
  newFolderAndMove: '新建文件夹并移动',
  noFoldersYet: '暂无文件夹',
  currentFolderBadge: '当前',
  undo: '撤销',
  toastFolderDeleted: (name) => `已移除文件夹“${name}”。`,
  toastMovedToFolder: (folderName) => `已移动到“${folderName}”。`,
  toastRemovedFromFolder: '已将对话移出文件夹。',
  toastBulkMoved: (count, folderName) => `已将 ${count} 个对话移动到“${folderName}”。`,
  toastBulkRemoved: (count) => `已将 ${count} 个对话移出文件夹。`,
  toastChatsDeleted: (deleted, skipped) =>
    skipped > 0
      ? `已从 Gemini 删除 ${deleted} 个对话（跳过 ${skipped} 个）。`
      : `已从 Gemini 删除 ${deleted} 个对话。`,
  toastDeleteSelectorError: '未找到 Gemini 删除菜单，界面可能已更新。',
  openInNewTab: '在新标签页中打开',
  selectChat: '选择',
  deselectChat: '取消选择',
  deleteFromGemini: '从 Gemini 永久删除',
  bulkMoveCount: (count) => `将 ${count} 个对话移动到文件夹`,
  bulkRemoveCount: (count) => `将 ${count} 个对话移出文件夹`,
  bulkDeleteCount: (count) => `从 Gemini 删除 ${count} 个对话`,
  clearSelection: '清除选择',
  selectedCount: (count) => `已选 ${count} 项`,
  selectAllVisible: '全选可见项',
  deselectAll: '清除选择',
  selectChatsHint: '选择对话',
  bulkMove: '移动',
  bulkRemove: '移出',
  bulkDelete: '删除',
  deleteChatsConfirmTitle: '从 Gemini 删除',
  deleteSingleChatBody: (title) => `确定从 Google Gemini 永久删除“${title}”吗？`,
  deleteBulkChatsBody: (count) => `确定从 Google Gemini 永久删除选中的 ${count} 个对话吗？`,
  deleteChatsWarning: '此操作会从你的 Google Gemini 账号中永久删除这些对话，且无法撤销。',
  deleteChatsNotLoadedNote: (count) =>
    `注意：有 ${count} 个所选对话当前未在侧边栏加载，可能需要向下滚动加载后才能删除。`,
  deleteChatsConfirmAction: '永久删除',
  deletingProgressTitle: '正在删除对话',
  deletingProgressStatus: (done, total) => `正在处理 ${done} / ${total}...`,
  stopDeleting: '停止',
  untitledChat: '未命名对话',
  colorNames: {
    default: '默认',
    blue: '蓝色',
    purple: '紫色',
    teal: '青色',
    green: '绿色',
    amber: '琥珀色',
    orange: '橙色',
    red: '红色',
    pink: '粉色'
  },
  popupTitle: 'Gemini Folders',
  popupConnected: '已连接到当前 Gemini 标签页',
  popupOffline: '未检测到 Gemini 标签页（显示上次账号）',
  popupAccount: '账号',
  popupHideRecentTitle: '在“最近”中隐藏',
  popupHideRecentDesc: '在下方“最近”列表中隐藏已归类的对话',
  popupStorageTitle: '存储与同步',
  popupSyncMode: 'Chrome Sync',
  popupLocalFallbackMode: '本地备份（配额已满）',
  popupExport: '导出 JSON',
  popupImport: '导入 JSON',
  popupDiagnostics: '复制 DOM 诊断信息',
  popupDiagnosticsCopied: '已复制匿名 DOM 诊断信息到剪贴板。',
  popupDiagnosticsFailed: '请打开 Gemini 标签页以获取实时诊断信息。',
  popupExported: '备份 JSON 已下载。',
  popupImported: (folders, chats) => `已导入：${folders} 个文件夹，${chats} 个对话。`,
  popupImportError: '无效的备份 JSON 文件。',
  popupImportConfirm: (folders, chats) =>
    `确定用 ${folders} 个文件夹和 ${chats} 个对话覆盖当前账号数据吗？`,
  popupStats: (folders, chats) => `${folders} 个文件夹 · ${chats} 个对话`,
  popupTabQuick: '快速访问',
  popupTabSettings: '设置与备份',
  popupOpenGemini: '打开 Gemini',
  popupCurrentChat: '当前对话',
  popupNoActiveChat: '打开任意对话后即可在此指定文件夹。',
  popupUncategorized: '未分类（最近）',
  popupSearchChatsPlaceholder: '搜索已归类对话...',
  popupNoSearchMatches: '无匹配对话。',
  popupEmptyQuickHint: '在 Gemini 中将对话放入文件夹后，可在此快速搜索并跳转。',
  popupExpandAll: '全部展开',
  popupCollapseAll: '全部折叠',
  popupExpandedAll: '已展开全部文件夹。',
  popupCollapsedAll: '已折叠全部文件夹。',
  popupLanguageTitle: '语言',
  popupLanguageAuto: '自动（Gemini）',
  popupExportMd: '导出 Markdown',
  popupExportedMd: 'Markdown 列表已下载。',
  popupImportModeTitle: '导入方式',
  popupImportMerge: '合并',
  popupImportReplace: '覆盖',
  popupImportedMerge: (folders, chats) => `已合并：+${folders} 个文件夹，+${chats} 个对话。`,
  popupImportMergeConfirm: (folders, chats) =>
    `将备份（${folders} 个文件夹，${chats} 个对话）合并到当前文件夹中吗？`,
  popupResetFolders: '重置文件夹',
  popupResetConfirm: '确定清空此账号的所有文件夹结构吗？Gemini 中的实际对话不会被删除。',
  popupResetDone: '已重置文件夹结构。'
};

const MESSAGE_MAP: Record<Locale, Messages> = {
  en: EN_MESSAGES,
  tr: TR_MESSAGES,
  es: ES_MESSAGES,
  pt: PT_MESSAGES,
  de: DE_MESSAGES,
  fr: FR_MESSAGES,
  ja: JA_MESSAGES,
  ko: KO_MESSAGES,
  zh: ZH_MESSAGES
};

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'tr', 'es', 'pt', 'de', 'fr', 'ja', 'ko', 'zh'];

export const LOCALE_ENDONYMS: ReadonlyArray<{ value: Locale; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'tr', label: 'Türkçe' },
  { value: 'es', label: 'Español' },
  { value: 'pt', label: 'Português' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'zh', label: '中文' }
];

export function detectLocale(docLang?: string | null): Locale {
  const lang = (docLang || (typeof navigator !== 'undefined' ? navigator.language : 'en'))
    .trim()
    .toLowerCase();
  const base = lang.split(/[-_]/)[0] || 'en';
  if (base in MESSAGE_MAP) {
    return base as Locale;
  }
  return 'en';
}

export function resolveLocale(
  languagePref?: LanguagePreference | null,
  docLang?: string | null
): Locale {
  if (languagePref && languagePref !== 'auto' && languagePref in MESSAGE_MAP) {
    return languagePref;
  }
  return detectLocale(docLang);
}

export function getMessages(locale: Locale): Messages {
  return MESSAGE_MAP[locale] ?? EN_MESSAGES;
}
