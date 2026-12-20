import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DOCS, buildBlocks, renderCss } from '../scripts/build.mjs';

/** Parse "selector { --a: b; }" blocks into a map selector -> { var: value }. @param {string} css */
function parse(css) {
  /** @type {Record<string, Record<string, string>>} */
  const out = {};
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? '').replace(/@import[^;]+;/, '').trim();
    const vars = (out[selector] ??= {});
    for (const d of (m[2] ?? '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
      vars[d[1] ?? ''] = (d[2] ?? '').trim();
  }
  return out;
}

const tokens = JSON.parse(readFileSync(resolve(DOCS, 'tokens.json'), 'utf8'));

describe('tokens build', () => {
  it('matches the FigCraft Tailwind export exactly (same selectors, variables and values)', () => {
    const expected = parse(readFileSync(resolve(DOCS, 'tokens.tailwind.css'), 'utf8'));
    const actual = parse(renderCss(buildBlocks(tokens)));
    expect(actual).toEqual(expected);
  });

  it('uses brand/700 for primary in light mode (white on brand/500 fails AA)', () => {
    const light = buildBlocks(tokens).find((b) => b.label === 'Theme · Light');
    expect(Object.fromEntries(light?.vars ?? [])['--color-primary']).toBe('var(--color-brand-700)');
  });
});
