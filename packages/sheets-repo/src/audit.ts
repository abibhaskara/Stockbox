import { createHash } from 'node:crypto';

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  surface: string;
  action: string;
  tab: string;
  row_id?: string;
  before?: string;
  after?: string;
};
export type AuditRow = AuditEntry & { prev_hash: string; hash: string };

/** `prev_hash` of the first row. */
export const GENESIS = '0'.repeat(64);

const ORDER = [
  'id',
  'at',
  'actor',
  'surface',
  'action',
  'tab',
  'row_id',
  'before',
  'after',
] as const;

/** hash = SHA-256(prev_hash + JSON of the row, fixed key order, empty fields left out). */
export function auditHash(prevHash: string, entry: AuditEntry): string {
  const row = Object.fromEntries(ORDER.flatMap((k) => (entry[k] ? [[k, entry[k]]] : [])));
  return createHash('sha256')
    .update(prevHash + JSON.stringify(row))
    .digest('hex');
}

export function chain(prevHash: string, entries: AuditEntry[]): AuditRow[] {
  let prev = prevHash;
  return entries.map((entry) => {
    const hash = auditHash(prev, entry);
    const row = { ...entry, prev_hash: prev, hash };
    prev = hash;
    return row;
  });
}

/** Position of the first row that was changed, removed or moved; -1 when the chain is intact. */
export function firstBrokenLink(rows: AuditRow[]): number {
  let prev = GENESIS;
  return rows.findIndex((row) => {
    const ok = row.prev_hash === prev && row.hash === auditHash(prev, row);
    prev = row.hash;
    return !ok;
  });
}
