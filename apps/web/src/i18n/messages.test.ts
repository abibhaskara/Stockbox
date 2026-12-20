import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import id from '../../messages/id.json';

const keys = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe('i18n messages', () => {
  it('id and en have exactly the same keys', () => {
    expect(keys(en).sort()).toEqual(keys(id).sort());
  });

  it('no Indonesian copy names internal tech terms (content rules)', () => {
    const text = JSON.stringify(id).toLowerCase();
    for (const banned of [
      'gemini',
      'database',
      'sinkronisasi',
      'sku',
      'invoice',
      'piutang',
      'hpp',
    ]) {
      expect(text, banned).not.toContain(banned);
    }
  });
});
