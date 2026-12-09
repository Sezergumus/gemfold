import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES, detectLocale, getMessages, resolveLocale } from '../src/shared/i18n';
import { FOLDER_COLORS } from '../src/shared/types';

describe('i18n localization', () => {
  it('detects supported locales from regional tags and falls back to English', () => {
    expect(detectLocale('en-US')).toBe('en');
    expect(detectLocale('tr')).toBe('tr');
    expect(detectLocale('es-419')).toBe('es');
    expect(detectLocale('pt-BR')).toBe('pt');
    expect(detectLocale('de-DE')).toBe('de');
    expect(detectLocale('fr-CA')).toBe('fr');
    expect(detectLocale('ja')).toBe('ja');
    expect(detectLocale('ko-KR')).toBe('ko');
    expect(detectLocale('zh-CN')).toBe('zh');
    expect(detectLocale('zh_TW')).toBe('zh');
    expect(detectLocale('sv-SE')).toBe('en');

    expect(resolveLocale('auto', 'tr')).toBe('tr');
    expect(resolveLocale('ja', 'tr')).toBe('ja');
    expect(resolveLocale(undefined, 'de-AT')).toBe('de');
  });

  it('provides complete, non-empty message strings and color labels for every locale', () => {
    const baseKeys = Object.keys(getMessages('en')).sort();

    for (const locale of SUPPORTED_LOCALES) {
      const msg = getMessages(locale);
      expect(Object.keys(msg).sort()).toEqual(baseKeys);

      expect(msg.foldersTitle.trim().length).toBeGreaterThan(0);
      expect(msg.deleteConfirmBody('Work', 2, 3)).toContain('Work');
      expect(msg.toastMovedToFolder('Work')).toContain('Work');
      expect(msg.toastChatsDeleted(2, 1)).toContain('2');
      expect(msg.selectedCount(5)).toContain('5');
      expect(msg.popupStats(3, 7)).toContain('3');

      for (const color of FOLDER_COLORS) {
        expect((msg.colorNames[color.id] || '').trim().length).toBeGreaterThan(0);
      }
    }
  });
});
