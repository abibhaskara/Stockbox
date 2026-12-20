import { describe, expect, it } from 'vitest';
import { formatIDR, formatNumber, formatQty, parseIdNumber } from './format';

const plain = (s: string) => s.replace(/\u00a0/g, ' ');

describe('formatIDR', () => {
  it('formats integer rupiah the id-ID way', () => {
    expect(plain(formatIDR(12500))).toBe('Rp 12.500');
    expect(plain(formatIDR(4250000))).toBe('Rp 4.250.000');
    expect(plain(formatIDR(0))).toBe('Rp 0');
  });
  it('uses a typographic minus before Rp', () => {
    expect(plain(formatIDR(-12500))).toBe('\u2212Rp 12.500');
  });
  it('refuses non-integer money (Invariant 4)', () => {
    expect(() => formatIDR(12.5)).toThrow(RangeError);
    expect(() => formatIDR(Number.NaN)).toThrow(RangeError);
  });
});

describe('formatQty / formatNumber', () => {
  it('groups thousands with dots and uses comma decimals', () => {
    expect(plain(formatQty(1250, 'pcs'))).toBe('1.250 pcs');
    expect(plain(formatQty(2.5, 'kg'))).toBe('2,5 kg');
    expect(formatNumber(-3)).toBe('\u22123');
  });
});

describe('parseIdNumber', () => {
  it.each([
    ['12.500', 12500],
    ['12500', 12500],
    ['Rp 12.500', 12500],
    ['rp12.500', 12500],
    ['12,5rb', 12500],
    ['12,5 rb', 12500],
    ['15k', 15000],
    ['1,5jt', 1500000],
    ['2 juta', 2000000],
    ['1.250.000', 1250000],
    ['-500', -500],
    ['\u2212Rp 500', -500],
  ])('money %s → %d', (input, expected) => {
    expect(parseIdNumber(input, 'money')).toBe(expected);
  });

  it.each(['', 'abc', '12,5', '1.2.3', '12.500,5', '1,2345rb'])('money rejects %s', (input) => {
    expect(parseIdNumber(input, 'money')).toBeNull();
  });

  it.each([
    ['2,5', 2.5],
    ['2.5', 2.5],
    ['1.250', 1250],
    ['0,125', 0.125],
    ['1,5rb', 1500],
  ])('quantity %s → %d', (input, expected) => {
    expect(parseIdNumber(input, 'quantity')).toBe(expected);
  });
});
