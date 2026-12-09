import { describe, expect, it } from 'vitest';
import {
  buildChatUrl,
  extractAccountIndexFromPath,
  extractChatIdFromUrl,
  extractEmailFromAriaLabel,
  hashEmailToAccountKey,
  maskEmail
} from '../src/shared/url';

describe('url helpers', () => {
  it('extracts chat IDs from standard /app paths and full URLs', () => {
    expect(extractChatIdFromUrl('/app/c_f513f64fad34be90')).toBe('c_f513f64fad34be90');
    expect(extractChatIdFromUrl('/u/1/app/abc123XYZ?hl=tr#frag')).toBe('abc123XYZ');
    expect(extractChatIdFromUrl('https://gemini.google.com/app/f513f64fad34be90')).toBe('f513f64fad34be90');
  });

  it('ignores bare /app and /gem/ routes', () => {
    expect(extractChatIdFromUrl('/app')).toBeNull();
    expect(extractChatIdFromUrl('/app/')).toBeNull();
    expect(extractChatIdFromUrl('/gem/some-gem/c_12345')).toBeNull();
    expect(extractChatIdFromUrl('')).toBeNull();
  });

  it('extracts multi-account /u/<N> index and preserves it in buildChatUrl', () => {
    expect(extractAccountIndexFromPath('/u/2/app/c_123')).toBe('2');
    expect(extractAccountIndexFromPath('/app/c_123')).toBeNull();

    expect(buildChatUrl('c_123', '/u/2/app')).toBe('/u/2/app/c_123');
    expect(buildChatUrl('c_123', '/app')).toBe('/app/c_123');
  });

  it('extracts, hashes, and masks Google account emails deterministically', () => {
    const aria = 'Google Account: Alex Rivera  \n(alex.example@gmail.com), Google One';
    const email = extractEmailFromAriaLabel(aria);
    expect(email).toBe('alex.example@gmail.com');

    const k1 = hashEmailToAccountKey('Alex.Example@gmail.com ');
    const k2 = hashEmailToAccountKey('alex.example@gmail.com');
    expect(k1).toBe(k2);
    expect(k1).toMatch(/^e_[0-9a-f]{16}$/);

    expect(maskEmail('alex.example@gmail.com')).toBe('a***e@gmail.com');
    expect(maskEmail('ab@gmail.com')).toBe('a*@gmail.com');
  });
});
