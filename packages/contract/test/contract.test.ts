import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OUTPUT_PATH, generate, readContract } from '../scripts/generate.mjs';
import { ID_PREFIX, ROW_SCHEMAS, TABS, lists, type RowTabKey } from '../src';

const ULID = '01JFZ8X9K2M3N4P5Q6R7S8T9VW';
const idFor = (prefix: string) => `${prefix}_${ULID}`;

type Col = (typeof TABS)[number]['columns'][number];

/** Builds a valid example value for a column from its contract metadata. */
function sample(col: Col): unknown {
  const c = col as Col & { enum?: string; ref?: string; prefix?: string };
  switch (c.type) {
    case 'id':
      return idFor(c.prefix!);
    case 'ref':
      return idFor(ID_PREFIX[c.ref as keyof typeof ID_PREFIX]);
    case 'enum': {
      const values = lists[c.enum as keyof typeof lists] as readonly string[];
      return values[0] ?? 'Minuman';
    }
    case 'money':
      return 12500;
    case 'int':
      return 1;
    case 'qty':
      return 2.5;
    case 'bool':
      return true;
    case 'date':
      return '2026-12-21';
    case 'datetime':
      return '2026-12-21T09:30:00+07:00';
    case 'url':
      return 'https://stockbox.id/n/abc';
    case 'phone':
      return '+6281234567890';
    case 'json':
      return '{"qty":1}';
    case 'formula':
      return 10;
    default:
      return 'contoh';
  }
}

const sampleRow = (key: RowTabKey) => {
  const tab = TABS.find((t) => t.key === key)!;
  return Object.fromEntries(tab.columns.map((c) => [c.key, sample(c)]));
};

describe('sheet contract', () => {
  it('generated code is up to date with docs/architecture/sheet-contract.schema.json', () => {
    expect(readFileSync(OUTPUT_PATH, 'utf8')).toBe(generate(readContract()));
  });

  it('has a row schema for every tab with columns', () => {
    const withColumns = TABS.filter((t) => t.columns.length > 0).map((t) => t.key);
    expect(Object.keys(ROW_SCHEMAS).sort()).toEqual([...withColumns].sort());
  });

  it.each(Object.keys(ROW_SCHEMAS) as RowTabKey[])('%s: a sample row round-trips', (key) => {
    const row = sampleRow(key);
    expect(ROW_SCHEMAS[key].parse(row)).toEqual(row);
  });

  it('rejects fractional rupiah (money is integer IDR)', () => {
    const row = { ...sampleRow('products'), price: 12500.5 };
    expect(ROW_SCHEMAS.products.safeParse(row).success).toBe(false);
  });

  it('rejects an id with the wrong prefix or a row number', () => {
    expect(
      ROW_SCHEMAS.products.safeParse({ ...sampleRow('products'), id: idFor('jl') }).success,
    ).toBe(false);
    expect(ROW_SCHEMAS.products.safeParse({ ...sampleRow('products'), id: '12' }).success).toBe(
      false,
    );
  });

  it('rejects a reference to the wrong tab', () => {
    const row = { ...sampleRow('sale_lines'), product_id: idFor(ID_PREFIX.customers) };
    expect(ROW_SCHEMAS.sale_lines.safeParse(row).success).toBe(false);
  });

  it('rejects values outside a system list but accepts owner-defined units', () => {
    expect(ROW_SCHEMAS.sales.safeParse({ ...sampleRow('sales'), status: 'Paid' }).success).toBe(
      false,
    );
    expect(ROW_SCHEMAS.products.safeParse({ ...sampleRow('products'), unit: 'ikat' }).success).toBe(
      true,
    );
  });

  it('keeps custom x_ fields on products', () => {
    const row = { ...sampleRow('products'), x_ukuran: 'L' };
    expect(ROW_SCHEMAS.products.parse(row)).toMatchObject({ x_ukuran: 'L' });
  });

  it('requires E.164 phone numbers', () => {
    const base = sampleRow('customers');
    expect(ROW_SCHEMAS.customers.safeParse({ ...base, whatsapp: '0812-3456-7890' }).success).toBe(
      false,
    );
  });
});
