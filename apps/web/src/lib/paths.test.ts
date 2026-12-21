import { describe, expect, it } from 'vitest';
import { safePath } from './paths';

describe('safePath', () => {
  it('keeps our own paths', () => expect(safePath('/akun?hapus=1')).toBe('/akun?hapus=1'));
  it.each([
    null,
    '//evil.example',
    '/\\evil.example',
    'https://evil.example',
    'javascript:alert(1)',
  ])('replaces %j', (path) => expect(safePath(path)).toBe('/beranda'));
});
