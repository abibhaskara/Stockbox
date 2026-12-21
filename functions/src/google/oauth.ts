import { createHash, randomBytes } from 'node:crypto';
import type { AppConfig } from '../config';

export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const SCOPES = ['openid', 'email', 'profile', DRIVE_FILE_SCOPE];

const TIMEOUT_MS = 10_000;

/** Google refused the request; `code` is the OAuth error code. Never carries token values. */
export class GoogleOAuthError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(`Google OAuth error: ${code} (${status})`);
    this.name = 'GoogleOAuthError';
  }
}

export interface GoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

export const randomToken = () => randomBytes(32).toString('base64url');
const challengeFor = (verifier: string) =>
  createHash('sha256').update(verifier).digest('base64url');

export class GoogleOAuth {
  constructor(
    private readonly config: AppConfig,
    private readonly clientSecret: () => Promise<string>,
  ) {}

  private get redirectUri() {
    return `${this.config.appOrigin}/api/auth/google/callback`;
  }

  authUrl(p: { state: string; nonce: string; verifier: string; forceConsent: boolean }): string {
    const url = new URL(this.config.google.authUrl);
    url.search = new URLSearchParams({
      client_id: this.config.google.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: SCOPES.join(' '),
      access_type: 'offline',
      // Google returns a refresh token on first consent only; force it when ours is gone.
      prompt: p.forceConsent ? 'consent' : 'select_account',
      state: p.state,
      nonce: p.nonce,
      code_challenge: challengeFor(p.verifier),
      code_challenge_method: 'S256',
    }).toString();
    return url.toString();
  }

  async exchangeCode(p: { code: string; verifier: string; nonce: string }) {
    const res = await this.post(this.config.google.tokenUrl, {
      grant_type: 'authorization_code',
      code: p.code,
      code_verifier: p.verifier,
      redirect_uri: this.redirectUri,
      client_id: this.config.google.clientId,
      client_secret: await this.clientSecret(),
    });
    return {
      identity: this.readIdToken(String(res.id_token ?? ''), p.nonce),
      refreshToken: typeof res.refresh_token === 'string' ? res.refresh_token : undefined,
      scopes: String(res.scope ?? '').split(' '),
    };
  }

  async refresh(refreshToken: string) {
    const res = await this.post(this.config.google.tokenUrl, {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.config.google.clientId,
      client_secret: await this.clientSecret(),
    });
    if (typeof res.access_token !== 'string') throw new GoogleOAuthError('no_access_token', 200);
    return { accessToken: res.access_token, expiresInSeconds: Number(res.expires_in ?? 0) };
  }

  /** Revokes the whole grant. A token Google no longer knows counts as revoked. */
  async revoke(refreshToken: string): Promise<void> {
    try {
      await this.post(this.config.google.revokeUrl, { token: refreshToken });
    } catch (error) {
      if (error instanceof GoogleOAuthError && error.code === 'invalid_token') return;
      throw error;
    }
  }

  private async post(url: string, form: Record<string, string>): Promise<Record<string, unknown>> {
    const res = await fetch(url, {
      method: 'POST',
      body: new URLSearchParams(form),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) throw new GoogleOAuthError(String(body.error ?? 'unknown'), res.status);
    return body;
  }

  /**
   * The ID token comes straight from Google's token endpoint over TLS, so the claims are checked
   * without the signature (OpenID Connect Core §3.1.3.7, point 6).
   */
  private readIdToken(idToken: string, nonce: string): GoogleIdentity {
    let claims: Record<string, unknown>;
    try {
      const payload = Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8');
      claims = JSON.parse(payload) as Record<string, unknown>;
    } catch {
      throw new GoogleOAuthError('bad_id_token', 200);
    }
    const valid =
      (claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com') &&
      claims.aud === this.config.google.clientId &&
      typeof claims.exp === 'number' &&
      claims.exp * 1000 > Date.now() &&
      claims.nonce === nonce &&
      typeof claims.sub === 'string' &&
      /^[A-Za-z0-9_-]{1,100}$/.test(claims.sub) &&
      typeof claims.email === 'string';
    if (!valid) throw new GoogleOAuthError('bad_id_token', 200);
    return {
      sub: claims.sub as string,
      email: claims.email as string,
      emailVerified: claims.email_verified === true,
      name: typeof claims.name === 'string' ? claims.name : undefined,
      picture: typeof claims.picture === 'string' ? claims.picture : undefined,
    };
  }
}
