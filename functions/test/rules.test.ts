import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, it } from 'vitest';

let env: RulesTestEnvironment;
let owner: Firestore;
let staff: Firestore;
let stranger: Firestore;
let anonymous: Firestore;

const DOCS: Record<string, Record<string, unknown>> = {
  'users/owner': { plan: 'free' },
  'users/owner/private/google': { ciphertext: 'x' },
  'databases/db_1': { ownerUid: 'owner', name: 'Toko Sari' },
  'databases/db_1/members/staff': { uid: 'staff', role: 'staf' },
  'databases/db_1/members/other': { uid: 'other', role: 'kasir' },
  'databases/db_1/members/staff/private/pin': { hash: 'x' },
  'usage/owner/months/202612': { messages: 3 },
  'config/flags': { 'billing.enabled': true },
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-stockbox-rules',
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    for (const [path, data] of Object.entries(DOCS)) {
      await setDoc(doc(ctx.firestore() as unknown as Firestore, path), data);
    }
  });
  const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
  owner = as('owner');
  staff = as('staff');
  stranger = as('stranger');
  anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore;
});
afterAll(() => env.cleanup());

const read = (db: Firestore, path: string) => getDoc(doc(db, path));

describe('users', () => {
  it('lets people read their own profile only', async () => {
    await assertSucceeds(read(owner, 'users/owner'));
    await assertFails(read(stranger, 'users/owner'));
    await assertFails(read(anonymous, 'users/owner'));
    await assertFails(getDocs(collection(owner, 'users')));
  });
  it('hides the encrypted Google permission from everyone, the owner included', async () => {
    await assertFails(read(owner, 'users/owner/private/google'));
    await assertFails(getDocs(collection(owner, 'users/owner/private')));
    await assertFails(read(stranger, 'users/owner/private/google'));
  });
});

describe('databases', () => {
  it('lets the owner and members open a store', async () => {
    await assertSucceeds(read(owner, 'databases/db_1'));
    await assertSucceeds(read(staff, 'databases/db_1'));
    await assertFails(read(stranger, 'databases/db_1'));
    await assertFails(read(anonymous, 'databases/db_1'));
  });
  it('lets the owner list their own stores, not all stores', async () => {
    const mine = (db: Firestore) =>
      query(collection(db, 'databases'), where('ownerUid', '==', 'owner'));
    await assertSucceeds(getDocs(mine(owner)));
    await assertFails(getDocs(mine(stranger)));
    await assertFails(getDocs(collection(owner, 'databases')));
  });
});

describe('members', () => {
  it('lets the owner see the team and staff see only themselves', async () => {
    await assertSucceeds(getDocs(collection(owner, 'databases/db_1/members')));
    await assertSucceeds(read(staff, 'databases/db_1/members/staff'));
    await assertFails(read(staff, 'databases/db_1/members/other'));
    await assertFails(getDocs(collection(staff, 'databases/db_1/members')));
    await assertFails(getDocs(collection(stranger, 'databases/db_1/members')));
  });
  it('lets staff find the stores they belong to', async () => {
    const of = (db: Firestore, uid: string) =>
      query(collectionGroup(db, 'members'), where('uid', '==', uid));
    await assertSucceeds(getDocs(of(staff, 'staff')));
    await assertFails(getDocs(of(stranger, 'staff')));
    await assertFails(getDocs(collectionGroup(staff, 'members')));
  });
  it('hides anything below a member, such as a PIN hash', async () => {
    await assertFails(read(staff, 'databases/db_1/members/staff/private/pin'));
    await assertFails(read(owner, 'databases/db_1/members/staff/private/pin'));
  });
});

describe('usage and everything else', () => {
  it('shows usage to its owner only', async () => {
    await assertSucceeds(read(owner, 'usage/owner/months/202612'));
    await assertFails(read(stranger, 'usage/owner/months/202612'));
  });
  it('denies collections without a rule', async () => {
    await assertFails(read(owner, 'config/flags'));
  });
});

describe('writes', () => {
  it.each(Object.keys(DOCS))('denies every client write to %s', async (path) => {
    await assertFails(setDoc(doc(owner, path), { uid: 'owner', ownerUid: 'owner' }));
    await assertFails(updateDoc(doc(owner, path), { role: 'pemilik', plan: 'pro' }));
    await assertFails(deleteDoc(doc(owner, path)));
  });
  it('denies creating a store or joining one', async () => {
    await assertFails(setDoc(doc(owner, 'databases/db_2'), { ownerUid: 'owner' }));
    await assertFails(
      setDoc(doc(stranger, 'databases/db_1/members/stranger'), { uid: 'stranger' }),
    );
  });
});
