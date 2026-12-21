import { deleteApp, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Accounts, NeedsReauthError } from '../src/accounts/accounts';
import { createApi } from '../src/api';
import { loadConfig, type AppConfig } from '../src/config';
import { localCipher } from '../src/google/cloud';
import { GoogleOAuth } from '../src/google/oauth';
import type { ApiResponse } from '../src/lib/http';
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
  const oauth = new GoogleOAuth(config, async () => 'fake-client-secret');
  accounts = new Accounts({ auth, db, oauth, cipher: localCipher() });
  handle = createApi({
    config,
    auth,
    accounts,
    oauth,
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
      logError: () => {},
    });
    const res = await old({ method: 'POST', path: '/account/delete', query: {}, headers });
    expect(res).toMatchObject({ status: 403, body: { error: 'recent_sign_in_required' } });
    expect((await db.doc(`users/${uid}`).get()).exists).toBe(true);
  });
});
