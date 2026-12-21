import { timingSafeEqual } from 'node:crypto';
import type { Auth } from 'firebase-admin/auth';
import { uidFor, type Accounts } from './accounts/accounts';
import type { AppConfig } from './config';
import { DRIVE_FILE_SCOPE, randomToken, type GoogleOAuth } from './google/oauth';
import {
  hostCookie,
  readCookie,
  safeReturnTo,
  type ApiRequest,
  type ApiResponse,
} from './lib/http';

export interface ApiDeps {
  config: AppConfig;
  auth: Auth;
  accounts: Accounts;
  oauth: GoogleOAuth;
  /** Ids and error names only, never tokens, emails or business data (Invariant 2). */
  logError: (message: string, details: Record<string, string>) => void;
}

/** What the browser remembers (HttpOnly) between leaving for Google and coming back. */
interface PendingSignIn {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
  consent: boolean;
}

/** Why sign-in stopped; the web app has a message for each (`/masuk/izin?gagal=…`). */
type SignInFailure = 'ditolak' | 'izin-file' | 'ulang';

const PENDING_SECONDS = 600;
const HANDOFF_SECONDS = 60;
/** Deleting an account needs a sign-in this recent. */
const RECENT_SIGN_IN_SECONDS = 600;

const sameString = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

function parsePending(value: string | undefined): PendingSignIn | undefined {
  if (!value) return undefined;
  try {
    const p = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as PendingSignIn;
    return p.state && p.nonce && p.verifier ? p : undefined;
  } catch {
    return undefined;
  }
}

export function createApi({ config, auth, accounts, oauth, logError }: ApiDeps) {
  const pendingCookie = hostCookie(config.appOrigin, 'sb_signin');
  const handoffCookie = hostCookie(config.appOrigin, 'sb_handoff');

  const redirect = (path: string, cookies: string[] = []): ApiResponse => ({
    status: 302,
    headers: { Location: path.startsWith('/') ? `${config.appOrigin}${path}` : path },
    cookies,
  });
  const error = (status: number, code: string): ApiResponse => ({ status, body: { error: code } });

  function start(returnTo: string, consent: boolean): ApiResponse {
    const pending: PendingSignIn = {
      state: randomToken(),
      nonce: randomToken(),
      verifier: randomToken(),
      returnTo,
      consent,
    };
    const value = Buffer.from(JSON.stringify(pending)).toString('base64url');
    return redirect(oauth.authUrl({ ...pending, forceConsent: consent }), [
      pendingCookie.set(value, PENDING_SECONDS),
    ]);
  }

  async function callback(req: ApiRequest): Promise<ApiResponse> {
    const pending = parsePending(readCookie(req, pendingCookie.name));
    const fail = (reason: SignInFailure) =>
      redirect(`/masuk/izin?gagal=${reason}`, [pendingCookie.clear]);

    if (!pending || !sameString(pending.state, req.query.state ?? '')) return fail('ulang');
    if (req.query.error) return fail(req.query.error === 'access_denied' ? 'ditolak' : 'ulang');
    if (!req.query.code) return fail('ulang');

    try {
      const { identity, refreshToken, scopes } = await oauth.exchangeCode({
        code: req.query.code,
        verifier: pending.verifier,
        nonce: pending.nonce,
      });
      // Google lets people untick single permissions.
      if (!scopes.includes(DRIVE_FILE_SCOPE)) return fail('izin-file');
      const returnTo = safeReturnTo(pending.returnTo);
      if (!refreshToken && !(await accounts.hasRefreshToken(uidFor(identity.sub)))) {
        return pending.consent ? fail('ulang') : start(returnTo, true);
      }
      const locale = readCookie(req, 'NEXT_LOCALE') === 'en' ? 'en' : 'id';
      const uid = await accounts.signIn(identity, refreshToken, locale);
      // The token travels in a one-minute HttpOnly cookie, never in a URL (history, logs).
      return redirect(`/masuk/selesai?ke=${encodeURIComponent(returnTo)}`, [
        pendingCookie.clear,
        handoffCookie.set(await auth.createCustomToken(uid), HANDOFF_SECONDS),
      ]);
    } catch (e) {
      logError('sign-in failed', { error: (e as Error).name, message: (e as Error).message });
      return fail('ulang');
    }
  }

  function session(req: ApiRequest): ApiResponse {
    const customToken = readCookie(req, handoffCookie.name);
    if (!customToken) return error(401, 'no_session');
    return { status: 200, body: { customToken }, cookies: [handoffCookie.clear] };
  }

  async function deleteAccount(req: ApiRequest): Promise<ApiResponse> {
    const idToken = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1];
    if (!idToken) return error(401, 'not_signed_in');
    let user;
    try {
      user = await auth.verifyIdToken(idToken, true);
    } catch {
      return error(401, 'not_signed_in');
    }
    if (Date.now() / 1000 - user.auth_time > RECENT_SIGN_IN_SECONDS) {
      return error(403, 'recent_sign_in_required');
    }
    try {
      await accounts.deleteAccount(user.uid);
      return { status: 200, body: { ok: true } };
    } catch (e) {
      logError('account deletion failed', {
        uid: user.uid,
        error: (e as Error).name,
        message: (e as Error).message,
      });
      return error(503, 'try_again');
    }
  }

  return async function handle(req: ApiRequest): Promise<ApiResponse> {
    switch (`${req.method} ${req.path}`) {
      case 'GET /auth/google/start':
        return start(safeReturnTo(req.query.returnTo), false);
      case 'GET /auth/google/callback':
        return callback(req);
      case 'POST /auth/session':
        return session(req);
      case 'POST /account/delete':
        return deleteAccount(req);
      default:
        return error(404, 'not_found');
    }
  };
}
