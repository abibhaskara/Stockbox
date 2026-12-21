import { randomUUID } from 'node:crypto';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { ApiError } from '../lib/http';

const LEASE_MS = 60_000; // longer than the function may run
const WAIT_MS = 10_000;
const REMEMBERED = 30;

interface LockState {
  holder?: string;
  expiresAt?: Timestamp;
  /** Head we were about to reach when the last writer stopped halfway. */
  pendingHead?: string;
  recentKeys?: string[];
}

export interface StoreWrite {
  /** Current end of the audit chain. */
  head: string;
  /** Call right before writing to the sheet, with the new end of the chain. */
  announce(newHead: string): Promise<void>;
}

/**
 * One writer per store at a time, so the audit chain stays a chain and two people cannot fill the
 * same line. Fits today's volume; the Cloud Tasks queue of quota-budget.md can replace it later.
 *
 * `key` makes a repeated request (double tap, network retry) harmless: the second one does nothing.
 */
export async function withStoreLock(
  db: Firestore,
  storeId: string,
  key: string,
  /** Reads the last hash in the sheet; used only to recover from a half-finished write. */
  lastHashInSheet: () => Promise<string>,
  work: (write: StoreWrite) => Promise<void>,
): Promise<void> {
  const store = db.collection('databases').doc(storeId);
  const lock = store.collection('private').doc('writer');
  const holder = randomUUID();
  const deadline = Date.now() + WAIT_MS;

  type Acquired = { head: string; pendingHead?: string } | 'busy' | 'done';
  const acquire = () =>
    db.runTransaction(async (tx): Promise<Acquired> => {
      const [state, storeDoc] = [await tx.get(lock), await tx.get(store)];
      const current = (state.data() ?? {}) as LockState;
      if (current.recentKeys?.includes(key)) return 'done';
      if (current.holder && current.expiresAt && current.expiresAt.toMillis() > Date.now()) {
        return 'busy';
      }
      const expiresAt = Timestamp.fromMillis(Date.now() + LEASE_MS);
      tx.set(lock, { holder, expiresAt }, { merge: true });
      return {
        head: storeDoc.get('auditHead') as string,
        ...(current.pendingHead ? { pendingHead: current.pendingHead } : {}),
      };
    });

  let got = await acquire();
  while (got === 'busy') {
    if (Date.now() > deadline) throw new ApiError(503, 'busy');
    await new Promise((done) => setTimeout(done, 200 + Math.random() * 300));
    got = await acquire();
  }
  if (got === 'done') return;

  let newHead: string | undefined;
  /** False once a sheet write may have happened without us knowing: the next writer checks. */
  let settled = true;
  try {
    let { head } = got;
    if (got.pendingHead && (await lastHashInSheet()) === got.pendingHead) head = got.pendingHead;
    await work({
      head,
      async announce(next) {
        await lock.update({ pendingHead: next });
        newHead = next;
        settled = false;
      },
    });
    settled = true;
    await db.runTransaction(async (tx) => {
      const recent = ((await tx.get(lock)).get('recentKeys') as string[] | undefined) ?? [];
      tx.update(store, { auditHead: newHead ?? head });
      tx.update(lock, {
        recentKeys: [...recent, key].slice(-REMEMBERED),
        pendingHead: FieldValue.delete(),
      });
    });
  } finally {
    await db
      .runTransaction(async (tx) => {
        if ((await tx.get(lock)).get('holder') !== holder) return;
        tx.update(lock, {
          holder: FieldValue.delete(),
          expiresAt: FieldValue.delete(),
          ...(settled && !newHead ? { pendingHead: FieldValue.delete() } : {}),
        });
      })
      .catch(() => {}); // the lease runs out by itself
  }
}
