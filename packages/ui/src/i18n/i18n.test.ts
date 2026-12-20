import { describe, expect, it } from 'vitest';
import { en } from './en';
import { id } from './id';

describe('ui strings', () => {
  it('id and en have exactly the same keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(id).sort());
  });
  it('id and en use the same placeholders per key', () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(id) as (keyof typeof id)[]) {
      expect(vars(en[key]), key).toEqual(vars(id[key]));
    }
  });
  it('no Indonesian copy names internal tech terms (content.md)', () => {
    const text = JSON.stringify(id).toLowerCase();
    for (const banned of [
      'gemini',
      'database',
      'sinkronisasi',
      'sku',
      'invoice',
      'piutang',
      'hpp',
      ' ai ',
    ]) {
      expect(text, banned).not.toContain(banned);
    }
  });
});
