import { deleteApp, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { firstBrokenLink, StoreFile, httpSheetsClient, type AuditRow } from '@stockbox/sheets-repo';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Accounts, NeedsReauthError } from '../src/accounts/accounts';
import { createApi } from '../src/api';
import { loadConfig, type AppConfig } from '../src/config';
import { addonTokenVerifier } from '../src/google/addon-token';
import { localCipher } from '../src/google/cloud';
import { GoogleOAuth } from '../src/google/oauth';
import type { ApiResponse } from '../src/lib/http';
import { Stores } from '../src/stores/stores';
import { createFakeGoogle } from './fake-google.mjs';

// The Auth emulator signs tokens for the project it was started with.
const PROJECT = 'demo-stockbox';
const google = createFakeGoogle();
let app: App;
let auth: Auth;
let db: Firestore;
let config: AppConfig;
let accounts: Accounts;
let handle: ReturnType<typeof createApi>;
const logs: unknown[] = [];
let n = 0;
let email = '';

beforeAll(async () => {
  await new Promise<void>((done) => google.server.listen(0, '127.0.0.1', done));
  const { port } = google.server.address() as AddressInfo;
  config = loadConfig({
    GCLOUD_PROJECT: PROJECT,
    FUNCTIONS_EMULATOR: 'true',
    FAKE_GOOGLE_ORIGIN: `http://127.0.0.1:${port}`,
  });
  app = initializeApp({ projectId: PROJECT }, 'api-test');
  auth = getAuth(app);
  db = getFirestore(app);
  db.settings({ ignoreUndefinedProperties: true });
  const oauth = new GoogleOAuth(config, async () => 'fake-client-secret');
  accounts = new Accounts({ auth, db, oauth, cipher: localCipher() });
  handle = createApi({
    config,
    auth,
    accounts,
    oauth,
    stores: new Stores({ db, accounts, config }),
    verifyAddonToken: addonTokenVerifier(config),
    logError: (message, details) => logs.push({ message, details }),
  });
});
afterAll(async () => {
  await deleteApp(app);
  google.server.close();
});
beforeEach(() => {
  email = `sari${++n}-${Date.now()}@example.com`;
  google.state.failRevoke = false;
  logs.length = 0;
});

const get = (path: string, query: Record<string, string> = {}, cookie?: string) =>
  handle({ method: 'GET', path, query, headers: { cookie } });
const post = (path: string, headers: Record<string, string> = {}) =>
  handle({ method: 'POST', path, query: {}, headers });

const cookieOf = (res: ApiResponse, name: string) =>
  res.cookies?.find((c) => c.startsWith(`${name}=`))?.split(';')[0];
const location = (res: ApiResponse) => new URL(res.headers?.Location ?? '');

async function start(returnTo?: string) {
  const res = await get('/auth/google/start', returnTo ? { returnTo } : {});
  return { params: location(res).searchParams, cookie: cookieOf(res, 'sb_signin')! };
}
async function signIn(options: { returnTo?: string; withoutDrive?: boolean } = {}) {
  const { params, cookie } = await start(options.returnTo);
  const code = google.allow(params, email, options);
  return get('/auth/google/callback', { code, state: params.get('state')! }, cookie);
}
const uidOf = async () => (await auth.getUserByEmail(email)).uid;
const privateDoc = (uid: string) => db.doc(`users/${uid}/private/google`);

/** What the browser does with the custom token. */
async function idTokenFor(uid: string) {
  const res = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: await auth.createCustomToken(uid),
        returnSecureToken: true,
      }),
    },
  );
  return ((await res.json()) as { idToken: string }).idToken;
}

describe('sign-in', () => {
  it('asks Google for the minimum: identity + drive.file, offline, PKCE', async () => {
    const { params } = await start();
    expect(params.get('scope')).toBe(
      'openid email profile https://www.googleapis.com/auth/drive.file',
    );
    expect(params.get('access_type')).toBe('offline');
    expect(params.get('code_challenge_method')).toBe('S256');
    expect(params.get('redirect_uri')).toBe('http://localhost:3000/api/auth/google/callback');
  });

  it('creates the account, stores only ciphertext and hands over a custom token once', async () => {
    const res = await signIn({ returnTo: '/akun' });
    expect(location(res).pathname + location(res).search).toBe('/masuk/selesai?ke=%2Fakun');
    const uid = await uidOf();
    expect((await db.doc(`users/${uid}`).get()).data()).toMatchObject({
      email,
      plan: 'free',
      locale: 'id',
      needsReauth: false,
    });
    const refreshToken = [...google.grants.keys()].at(-1)!;
    const stored = JSON.stringify((await privateDoc(uid).get()).data());
    expect(refreshToken).toMatch(/^fake-refresh-/);
    expect(stored).not.toContain(refreshToken);
    expect(JSON.stringify(res)).not.toContain(refreshToken);

    const session = await post('/auth/session', { cookie: cookieOf(res, 'sb_handoff')! });
    expect(session.status).toBe(200);
    expect(session.cookies?.[0]).toContain('Max-Age=0');
    expect((await post('/auth/session')).status).toBe(401);
  });

  it('does not ask a returning owner for permission again, and keeps their plan', async () => {
    await signIn();
    const uid = await uidOf();
    await db.doc(`users/${uid}`).update({ plan: 'pro' });
    const res = await signIn();
    expect(location(res).pathname).toBe('/masuk/selesai');
    expect((await db.doc(`users/${uid}`).get()).get('plan')).toBe('pro');
  });

  it('asks once more when Google sends no permission and we have none stored', async () => {
    await signIn();
    await privateDoc(await uidOf()).delete();
    const res = await signIn();
    expect(location(res).searchParams.get('prompt')).toBe('consent');
    const { searchParams } = location(res);
    const again = await get(
      '/auth/google/callback',
      { code: google.allow(searchParams, email), state: searchParams.get('state')! },
      cookieOf(res, 'sb_signin'),
    );
    expect(location(again).pathname).toBe('/masuk/selesai');
  });

  const failure = (res: ApiResponse) => location(res).searchParams.get('gagal');

  it('explains a refusal', async () => {
    const { params, cookie } = await start();
    const query = { error: 'access_denied', state: params.get('state')! };
    expect(failure(await get('/auth/google/callback', query, cookie))).toBe('ditolak');
  });

  it('refuses a sign-in without the file permission, and creates no account', async () => {
    expect(failure(await signIn({ withoutDrive: true }))).toBe('izin-file');
    await expect(auth.getUserByEmail(email)).rejects.toThrow();
  });

  it('refuses a wrong state, a missing cookie and a code from another browser', async () => {
    const a = await start();
    const b = await start();
    const code = google.allow(a.params, email);
    const state = a.params.get('state')!;
    expect(failure(await get('/auth/google/callback', { code, state }))).toBe('ulang');
    expect(failure(await get('/auth/google/callback', { code, state }, b.cookie))).toBe('ulang');
    // Right state for browser b, but the code was issued for browser a's PKCE challenge.
    const mixed = { code, state: b.params.get('state')! };
    expect(failure(await get('/auth/google/callback', mixed, b.cookie))).toBe('ulang');
    expect(JSON.stringify(logs)).not.toContain(code);
  });

  it('never redirects outside the app', async () => {
    const res = await signIn({ returnTo: 'https://evil.example' });
    expect(location(res).origin).toBe('http://localhost:3000');
    expect(location(res).searchParams.get('ke')).toBe('/beranda');
  });
});

describe('revoked Google access', () => {
  it('flags the owner and their stores, then clears the flags after signing in again', async () => {
    await signIn();
    const uid = await uidOf();
    await db.doc('databases/db_revoked').set({ ownerUid: uid, name: 'Toko Uji' });
    await db.doc('databases/db_someone_else').set({ ownerUid: 'x', name: 'Lain' });
    expect(await accounts.accessTokenFor(uid)).toMatch(/^at-/);

    google.grants.clear();
    await expect(accounts.accessTokenFor(uid)).rejects.toThrow(NeedsReauthError);
    expect((await db.doc(`users/${uid}`).get()).get('needsReauth')).toBe(true);
    expect((await db.doc('databases/db_revoked').get()).get('needsReauth')).toBe(true);
    expect((await db.doc('databases/db_someone_else').get()).get('needsReauth')).toBeUndefined();
    expect((await privateDoc(uid).get()).exists).toBe(false);

    const res = await signIn(); // no refresh token from Google → asks for consent
    const { searchParams } = location(res);
    await get(
      '/auth/google/callback',
      { code: google.allow(searchParams, email), state: searchParams.get('state')! },
      cookieOf(res, 'sb_signin'),
    );
    expect((await db.doc(`users/${uid}`).get()).get('needsReauth')).toBe(false);
    expect((await db.doc('databases/db_revoked').get()).get('needsReauth')).toBe(false);
    expect(await accounts.accessTokenFor(uid)).toMatch(/^at-/);
  });
});

describe('delete my account', () => {
  async function account() {
    await signIn();
    const uid = await uidOf();
    await db.doc(`databases/${uid}`).set({ ownerUid: uid });
    await db.doc(`databases/${uid}/members/staff`).set({ uid: 'staff', role: 'staf' });
    await db.doc(`databases/shared`).set({ ownerUid: 'boss' });
    await db.doc(`databases/shared/members/${uid}`).set({ uid, role: 'admin' });
    await db.doc(`usage/${uid}/months/202612`).set({ messages: 1 });
    return { uid, headers: { authorization: `Bearer ${await idTokenFor(uid)}` } };
  }

  it('revokes Google access and removes every trace, but nothing of other people', async () => {
    const { uid, headers } = await account();
    const refreshToken = [...google.grants.keys()].at(-1)!;
    expect(await post('/account/delete', headers)).toMatchObject({ status: 200 });
    expect(google.state.revoked).toContain(refreshToken);
    for (const path of [
      `users/${uid}`,
      `users/${uid}/private/google`,
      `databases/${uid}`,
      `databases/${uid}/members/staff`,
      `databases/shared/members/${uid}`,
      `usage/${uid}/months/202612`,
    ]) {
      expect((await db.doc(path).get()).exists, path).toBe(false);
    }
    expect((await db.doc('databases/shared').get()).exists).toBe(true);
    await expect(auth.getUser(uid)).rejects.toThrow();
    expect((await post('/account/delete', headers)).status).toBe(401);
  });

  it('keeps everything when Google cannot be reached, so it can be retried', async () => {
    const { uid, headers } = await account();
    google.state.failRevoke = true;
    expect((await post('/account/delete', headers)).status).toBe(503);
    expect((await privateDoc(uid).get()).exists).toBe(true);
    google.state.failRevoke = false;
    expect((await post('/account/delete', headers)).status).toBe(200);
  });

  it('needs a signed-in caller', async () => {
    expect((await post('/account/delete')).status).toBe(401);
    expect((await post('/account/delete', { authorization: 'Bearer nope' })).status).toBe(401);
  });

  it('needs a recent sign-in', async () => {
    const { uid, headers } = await account();
    const old = createApi({
      config,
      accounts,
      oauth: new GoogleOAuth(config, async () => ''),
      auth: {
        verifyIdToken: async () => ({ uid, auth_time: Date.now() / 1000 - 3600 }),
      } as unknown as Auth,
      stores: undefined as unknown as Stores,
      verifyAddonToken: async () => '',
      logError: () => {},
    });
    const res = await old({ method: 'POST', path: '/account/delete', query: {}, headers });
    expect(res).toMatchObject({ status: 403, body: { error: 'recent_sign_in_required' } });
    expect((await db.doc(`users/${uid}`).get()).exists).toBe(true);
  });
});

describe('stores', () => {
  const send = (path: string, body: unknown, headers: Record<string, string>) =>
    handle({ method: 'POST', path, query: {}, headers, body });
  let taps = 0;
  const key = () => `request-${++taps}-${Date.now()}`;

  async function owner() {
    await signIn();
    const uid = await uidOf();
    return { uid, headers: { authorization: `Bearer ${await idTokenFor(uid)}` } };
  }
  async function store() {
    const who = await owner();
    const res = await send('/stores', { name: 'Toko Uji', template: 'retail' }, who.headers);
    expect(res.status).toBe(201);
    const { storeId, spreadsheetId } = res.body as { storeId: string; spreadsheetId: string };
    const file = () =>
      new StoreFile(
        httpSheetsClient({ accessToken: async () => 'x', sheetsUrl: config.sheetsUrl! }),
        spreadsheetId,
      );
    const sidebar = {
      'x-stockbox-surface': 'sidebar',
      authorization: `Bearer ${JSON.stringify({ aud: 'fake-addon-client', sub: who.uid.replace('google_', '') })}`,
    };
    return { ...who, storeId, spreadsheetId, file, sidebar };
  }
  const audit = async (file: StoreFile) =>
    (await file.read('_audit')).rows as unknown as AuditRow[];
  const beras = { name: 'Beras', unit: 'kg', price: 15000, cost: 12000, minStock: 5 };

  it('builds the file, registers it, and starts the audit chain', async () => {
    const s = await store();
    const doc = (await db.doc(`databases/${s.storeId}`).get()).data()!;
    expect(doc).toMatchObject({
      ownerUid: s.uid,
      spreadsheetId: s.spreadsheetId,
      template: 'retail',
    });
    expect((await db.doc(`databases/${s.storeId}/members/${s.uid}`).get()).get('role')).toBe(
      'pemilik',
    );
    const rows = await audit(s.file());
    expect(firstBrokenLink(rows)).toBe(-1);
    expect(rows.at(-1)!.hash).toBe(doc.auditHead);
  });

  it('removes the half-built file when building fails', async () => {
    const { headers } = await owner();
    const before = google.sheets.files.size;
    // create works, the big write is refused
    const original = google.sheets.handle;
    google.sheets.handle = (m, p, b) =>
      p.endsWith(':batchUpdate') ? [400, { error: {} }] : original(m, p, b);
    const res = await send('/stores', { name: 'Gagal', template: 'blank' }, headers);
    google.sheets.handle = original;
    expect(res.status).toBe(500);
    expect(google.sheets.files.size).toBe(before);
  });

  it('records a product and stock moves from the sidebar, with an unbroken audit chain', async () => {
    const s = await store();
    const created = await send(
      `/stores/${s.storeId}/products`,
      { ...beras, key: key(), initialStock: 10 },
      s.sidebar,
    );
    expect(created.status).toBe(201);
    const { productId } = created.body as { productId: string };
    const move = (body: object) =>
      send(`/stores/${s.storeId}/stock`, { key: key(), productId, ...body }, s.sidebar);
    expect((await move({ direction: 'in', qty: 2.5 })).status).toBe(200);
    expect((await move({ direction: 'out', qty: 1, reason: 'Hilang' })).status).toBe(200);
    expect((await move({ direction: 'out', qty: 1 })).status).toBe(400);
    expect((await move({ direction: 'in', qty: -3 })).status).toBe(400);

    const ledger = (await s.file().read('stock_movements')).rows;
    expect(ledger.map((r) => [r.type, r.qty, r.surface])).toEqual([
      ['Awal', 10, 'sidebar'],
      ['Barang datang', 2.5, 'sidebar'],
      ['Keluar', -1, 'sidebar'],
    ]);
    const rows = await audit(s.file());
    expect(rows.map((r) => r.action)).toEqual([
      'store.create',
      'product.create',
      'stock.initial',
      'stock.in',
      'stock.out',
    ]);
    expect(firstBrokenLink(rows)).toBe(-1);
    const doc = await db.doc(`databases/${s.storeId}`).get();
    expect(doc.get('auditHead')).toBe(rows.at(-1)!.hash);
    // Invariant 2: nothing about the goods in Firestore.
    const lock = await db.doc(`databases/${s.storeId}/private/writer`).get();
    expect(JSON.stringify([doc.data(), lock.data()])).not.toMatch(/Beras|15000|brg_/);
  });

  it('finds a deleted column, puts it back with its values, and records the repair', async () => {
    const s = await store();
    const path = `/stores/${s.storeId}`;
    await send(`${path}/products`, { ...beras, key: key(), initialStock: 10 }, s.sidebar);
    const none = await send(`${path}/repair`, { key: key() }, s.sidebar);
    expect(none).toMatchObject({ status: 200, body: { repaired: [] } });

    const { sheetId, columns } = (await s.file().layout()).get('stock_movements')!;
    google.sheets.deleteColumn(s.spreadsheetId, sheetId, columns.get('qty')!);
    const found = [{ kind: 'column', tab: 'Riwayat Stok', column: 'Jumlah' }];
    expect((await send(`${path}/check`, {}, s.sidebar)).body).toEqual({ problems: found });
    const member = db.doc(`databases/${s.storeId}/members/${s.uid}`);
    await member.update({ role: 'staf' });
    expect((await send(`${path}/repair`, { key: key() }, s.sidebar)).status).toBe(403);
    await member.update({ role: 'pemilik' });
    const res = await send(`${path}/repair`, { key: key() }, s.sidebar);
    expect(res).toMatchObject({ status: 200, body: { repaired: found } });
    expect((await send(`${path}/check`, {}, s.sidebar)).body).toEqual({ problems: [] });
    expect((await s.file().read('stock_movements')).rows[0]!.qty).toBe(10);

    const rows = await audit(s.file());
    expect(rows.map((r) => r.action)).toEqual([
      'store.create',
      'product.create',
      'stock.initial',
      'store.repair',
    ]);
    expect(firstBrokenLink(rows)).toBe(-1);

    google.sheets.deleteColumn(s.spreadsheetId, sheetId, columns.get('id')!);
    const refused = await send(`${path}/repair`, { key: key() }, s.sidebar);
    expect(refused).toMatchObject({ status: 409, body: { error: 'ids_missing' } });
  });

  it('lists products with their stock, and changes one with its history kept', async () => {
    const s = await store();
    const base = `/stores/${s.storeId}`;
    const read = (path: string) =>
      handle({ method: 'GET', path: `${base}${path}`, query: {}, headers: s.headers });
    const made = await send(
      `${base}/products`,
      { ...beras, category: 'Makanan', key: key(), initialStock: 0.1 },
      s.headers,
    );
    const { productId } = made.body as { productId: string };
    const one = `/products/${productId}`;
    await send(`${base}/stock`, { key: key(), productId, direction: 'in', qty: 0.2 }, s.headers);

    const view = {
      id: productId,
      name: 'Beras',
      category: 'Makanan',
      price: 15000,
      cost: 12000,
      minStock: 5,
      onHand: 0.3,
      active: true,
      rev: 1,
    };
    expect(await read('/products')).toMatchObject({ status: 200, body: { products: [view] } });
    expect((await read(one)).body).toMatchObject({
      product: view,
      history: [
        { type: 'Barang datang', qty: 0.2 },
        { type: 'Awal', qty: 0.1 },
      ],
    });
    expect((await read('/products/brg_NONE')).status).toBe(404);

    const change = (body: object) =>
      send(`${base}${one}`, { key: key(), rev: 1, ...body }, s.headers);
    expect((await change({ category: 'Bukan kategori' })).status).toBe(400);
    expect((await change({ price: 16000.5 })).status).toBe(400);
    expect(await change({ name: 'Beras premium', price: 16000, minStock: null })).toMatchObject({
      status: 200,
    });
    expect((await change({ price: 1 })).body).toEqual({ error: 'changed' }); // an old version
    expect((await read(one)).body).toMatchObject({
      product: { ...view, name: 'Beras premium', price: 16000, minStock: null, rev: 2 },
    });

    await send(`${base}/products`, { ...beras, name: 'Gula', key: key() }, s.headers);
    expect((await change({ rev: 2, name: ' gula ' })).body).toEqual({ error: 'name_taken' });
    expect((await change({ rev: 2, price: 16000 })).status).toBe(200); // nothing to change
    const rows = await audit(s.file());
    const updates = rows.filter((r) => r.action === 'product.update');
    expect(updates).toHaveLength(1);
    expect(JSON.parse(updates[0]!.before!)).toMatchObject({ name: 'Beras', price: 15000 });
    expect(JSON.parse(updates[0]!.after!)).toMatchObject({ name: 'Beras premium', price: 16000 });
    expect(firstBrokenLink(rows)).toBe(-1);

    // A cashier sees what to sell, not what it cost, and changes nothing here.
    await db.doc(`databases/${s.storeId}/members/${s.uid}`).update({ role: 'kasir' });
    const { products } = (await read('/products')).body as { products: object[] };
    expect(products[0]).not.toHaveProperty('cost');
    expect((await change({ rev: 2, price: 1 })).status).toBe(403);
    await db.doc(`databases/${s.storeId}/members/${s.uid}`).delete();
    expect((await read('/products')).status).toBe(404);
  });

  it('fills a store with samples and removes them again, except what became real', async () => {
    const { uid, headers } = await owner();
    const made = await send(
      '/stores',
      { name: 'Contoh', template: 'retail', withSamples: true },
      headers,
    );
    const { storeId, spreadsheetId } = made.body as { storeId: string; spreadsheetId: string };
    const client = httpSheetsClient({ accessToken: async () => 'x', sheetsUrl: config.sheetsUrl! });
    const file = () => new StoreFile(client, spreadsheetId);
    const flag = async () => (await db.doc(`databases/${storeId}`).get()).get('hasSamples');
    expect(await flag()).toBe(true);
    const products = (await file().read('products')).rows;
    expect(products).toHaveLength(4);

    const move = { key: key(), productId: products[0]!.id, direction: 'in', qty: 3 };
    expect((await send(`/stores/${storeId}/stock`, move, headers)).status).toBe(200);
    await send(`/stores/${storeId}/products`, { ...beras, key: key(), initialStock: 7 }, headers);

    const path = `/stores/${storeId}/remove-samples`;
    const member = db.doc(`databases/${storeId}/members/${uid}`);
    await member.update({ role: 'kasir' });
    expect((await send(path, { key: key() }, headers)).status).toBe(403);
    await member.update({ role: 'pemilik' });
    const body = { key: key() };
    for (let i = 0; i < 2; i++) {
      expect((await send(path, body, headers)).status).toBe(200); // twice is harmless
    }
    expect(await flag()).toBe(false);
    expect((await file().read('products')).rows.map((r) => r.name)).toEqual(['Beras']);
    expect((await file().read('stock_movements')).rows.map((r) => r.qty)).toEqual([7]);
    const rows = await audit(file());
    expect(rows.filter((r) => r.action === 'sample.remove')).toHaveLength(4 + 5);
    expect(firstBrokenLink(rows)).toBe(-1);
  });

  it('keeps ten simultaneous moves in one chain, and a repeated tap counts once', async () => {
    const s = await store();
    const { productId } = (
      await send(`/stores/${s.storeId}/products`, { ...beras, key: key() }, s.headers)
    ).body as { productId: string };
    const same = key();
    const bodies = [
      ...Array.from({ length: 8 }, () => ({ key: key() })),
      { key: same },
      { key: same },
    ];
    const results = await Promise.all(
      bodies.map((b) =>
        send(`/stores/${s.storeId}/stock`, { ...b, productId, direction: 'in', qty: 1 }, s.headers),
      ),
    );
    expect(results.map((r) => r.status)).toEqual(Array(10).fill(200));
    expect((await s.file().read('stock_movements')).rows).toHaveLength(9);
    expect(firstBrokenLink(await audit(s.file()))).toBe(-1);
  }, 30_000);

  it('continues the chain after a write whose answer was lost', async () => {
    const s = await store();
    const original = google.sheets.handle;
    google.sheets.handle = (m, p, b) => {
      const answer = original(m, p, b);
      return p.endsWith(':batchUpdate') ? [502, {}] : answer; // done, but we never hear it
    };
    const lost = await send(`/stores/${s.storeId}/products`, { ...beras, key: key() }, s.headers);
    google.sheets.handle = original;
    expect(lost.status).toBe(500);
    const gula = { ...beras, name: 'Gula', key: key() };
    expect((await send(`/stores/${s.storeId}/products`, gula, s.headers)).status).toBe(201);
    const rows = await audit(s.file());
    expect(rows).toHaveLength(3);
    expect(firstBrokenLink(rows)).toBe(-1);
  });

  it('refuses a second product with the same name', async () => {
    const s = await store();
    const path = `/stores/${s.storeId}/products`;
    await send(path, { ...beras, key: key() }, s.headers);
    const again = await send(path, { ...beras, name: ' beras', key: key() }, s.headers);
    expect(again).toMatchObject({ status: 409, body: { error: 'name_taken' } });
  });

  it('keeps strangers out and staff within their role', async () => {
    const s = await store();
    email = `lain-${email}`;
    const other = await owner();
    const add = (headers: Record<string, string>) =>
      send(`/stores/${s.storeId}/products`, { ...beras, key: key() }, headers);
    expect(await add(other.headers)).toMatchObject({ status: 404 });
    await db
      .doc(`databases/${s.storeId}/members/${other.uid}`)
      .set({ uid: other.uid, role: 'staf' });
    expect(await add(other.headers)).toMatchObject({ status: 403 });
    expect(await add({})).toMatchObject({ status: 401 });
  });

  it('refuses sidebar tokens from another app or for people without an account', async () => {
    const s = await store();
    const as = (token: object) => ({
      'x-stockbox-surface': 'sidebar',
      authorization: `Bearer ${JSON.stringify(token)}`,
    });
    const add = (headers: Record<string, string>) =>
      send(`/stores/${s.storeId}/products`, { ...beras, key: key() }, headers);
    const sub = s.uid.replace('google_', '');
    expect(await add(as({ aud: 'someone-else', sub }))).toMatchObject({
      status: 401,
      body: { error: 'not_signed_in' },
    });
    expect(await add(as({ aud: 'fake-addon-client', sub: 'nobody' }))).toMatchObject({
      status: 401,
      body: { error: 'no_account' },
    });
  });

  it('asks the owner to sign in again when Google access is gone', async () => {
    const s = await store();
    google.grants.clear();
    const res = await send(`/stores/${s.storeId}/products`, { ...beras, key: key() }, s.sidebar);
    expect(res).toMatchObject({ status: 409, body: { error: 'needs_reauth' } });
    expect((await db.doc(`databases/${s.storeId}`).get()).get('needsReauth')).toBe(true);
  });
});
