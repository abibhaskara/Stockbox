import { describe, expect, it } from 'vitest';
import { loadConfig } from '../config';
import { hostCookie, readCookie, safeReturnTo } from './http';

describe('safeReturnTo', () => {
  it.each(['/beranda', '/akun?hapus=1', '/toko/db_01/stok'])('keeps %s', (path) => {
    expect(safeReturnTo(path)).toBe(path);
  });
  it.each([
    undefined,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/a\r\nSet-Cookie: x=1',
    'beranda',
    `/${'a'.repeat(300)}`,
  ])('replaces %j with the home page', (path) => {
    expect(safeReturnTo(path)).toBe('/beranda');
  });
});

describe('cookies', () => {
  it('uses Secure and __Host- on https', () => {
    const c = hostCookie('https://app.example', 'x');
    expect(c.set('v', 60)).toBe('__Host-x=v; Max-Age=60; Path=/; HttpOnly; SameSite=Lax; Secure');
  });
  it('reads one cookie by its exact name', () => {
    const req = { method: 'GET', path: '/', query: {}, headers: { cookie: 'ax=1; x=a=b; y=2' } };
    expect(readCookie(req, 'x')).toBe('a=b');
    expect(readCookie(req, 'z')).toBeUndefined();
  });
});

describe('loadConfig', () => {
  it('never uses local mode outside the emulator or for a real project', () => {
    expect(() => loadConfig({ GCLOUD_PROJECT: 'demo-stockbox' })).toThrow();
    const real = loadConfig({ GCLOUD_PROJECT: 'stockbox-umkm-dev', FUNCTIONS_EMULATOR: 'true' });
    expect(real.local).toBe(false);
    expect(real.google.tokenUrl).toBe('https://oauth2.googleapis.com/token');
  });
});
