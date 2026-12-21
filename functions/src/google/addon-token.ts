import { OAuth2Client } from 'google-auth-library';
import type { AppConfig } from '../config';

/** Checks a sidebar identity token (`ScriptApp.getIdentityToken()`) and returns Google's `sub`. */
export type VerifyAddonToken = (token: string) => Promise<string>;

/** The token is genuine but was issued to an app we don't know. `audience` is a public id. */
export class UnknownAddonError extends Error {
  constructor(readonly audience: string) {
    super(`Identity token for unknown client ${audience}`);
    this.name = 'UnknownAddonError';
  }
}

export function addonTokenVerifier(config: AppConfig): VerifyAddonToken {
  const known = (audience: string) => {
    if (!config.addonClientIds.includes(audience)) throw new UnknownAddonError(audience);
  };
  if (config.local) {
    // Emulator only: the token is plain JSON.
    return async (token) => {
      const { aud, sub } = JSON.parse(token) as { aud: string; sub: string };
      known(aud);
      return sub;
    };
  }
  const client = new OAuth2Client();
  return async (token) => {
    // Signature, issuer and expiry are checked here; the audience right after, to name it in logs.
    const claims = (await client.verifyIdToken({ idToken: token })).getPayload();
    if (!claims?.sub) throw new Error('Identity token without a subject');
    known(claims.aud);
    return claims.sub;
  };
}
