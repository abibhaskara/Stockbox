import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';

/** Encrypts Google refresh tokens. `context` (the uid) must match on decrypt. */
export interface TokenCipher {
  encrypt(plaintext: string, context: string): Promise<string>;
  decrypt(ciphertext: string, context: string): Promise<string>;
}

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const LOCATION = 'asia-southeast2';

let auth: GoogleAuth | undefined;
async function call<T>(url: string, data?: unknown): Promise<T> {
  auth ??= new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
  const client = await auth.getClient();
  try {
    const res = await client.request<T>({
      url,
      method: data ? 'POST' : 'GET',
      data,
      timeout: 10_000,
    });
    return res.data;
  } catch (error) {
    // The original error holds the request body (a plaintext token): never let it reach the logs.
    const status = (error as { status?: number }).status ?? 'network';
    // eslint-disable-next-line preserve-caught-error -- the cause would carry the token
    throw new Error(`Google Cloud call failed (${status}): ${new URL(url).pathname}`);
  }
}

/** Cloud KMS key `stockbox/refresh-tokens`. */
export function kmsCipher(projectId: string): TokenCipher {
  const key = `https://cloudkms.googleapis.com/v1/projects/${projectId}/locations/${LOCATION}/keyRings/stockbox/cryptoKeys/refresh-tokens`;
  return {
    async encrypt(plaintext, context) {
      const res = await call<{ ciphertext: string }>(`${key}:encrypt`, {
        plaintext: b64(plaintext),
        additionalAuthenticatedData: b64(context),
      });
      return res.ciphertext;
    },
    async decrypt(ciphertext, context) {
      const res = await call<{ plaintext: string }>(`${key}:decrypt`, {
        ciphertext,
        additionalAuthenticatedData: b64(context),
      });
      return Buffer.from(res.plaintext, 'base64').toString('utf8');
    },
  };
}

/** Emulator and tests only: AES-GCM with a fixed key. Protects nothing. */
export function localCipher(): TokenCipher {
  const key = Buffer.alloc(32, 7);
  return {
    async encrypt(plaintext, context) {
      const iv = randomBytes(12);
      const c = createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(context));
      const data = Buffer.concat([c.update(plaintext, 'utf8'), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), data]).toString('base64');
    },
    async decrypt(ciphertext, context) {
      const raw = Buffer.from(ciphertext, 'base64');
      const d = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12))
        .setAAD(Buffer.from(context))
        .setAuthTag(raw.subarray(12, 28));
      return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
    },
  };
}

/** Reads a secret from Secret Manager; re-read every 10 minutes so rotation needs no redeploy. */
export function secretReader(projectId: string, name: string): () => Promise<string> {
  let cached: { value: string; at: number } | undefined;
  return async () => {
    if (cached && Date.now() - cached.at < 600_000) return cached.value;
    const res = await call<{ payload: { data: string } }>(
      `https://secretmanager.googleapis.com/v1/projects/${projectId}/secrets/${name}/versions/latest:access`,
    );
    cached = { value: Buffer.from(res.payload.data, 'base64').toString('utf8'), at: Date.now() };
    return cached.value;
  };
}
