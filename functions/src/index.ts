import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { logger, setGlobalOptions } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';
import { Accounts } from './accounts/accounts';
import { createApi } from './api';
import { loadConfig } from './config';
import { kmsCipher, localCipher, secretReader } from './google/cloud';
import { addonTokenVerifier } from './google/addon-token';
import { GoogleOAuth } from './google/oauth';
import { healthPayload } from './health';
import { Stores } from './stores/stores';

// Jakarta region; runs as the least-privilege account from infra/provision.sh.
setGlobalOptions({
  region: 'asia-southeast2',
  maxInstances: 10,
  serviceAccount: 'functions-runtime@',
});

export const health = onRequest((_req, res) => {
  res.set('Cache-Control', 'no-store').json(healthPayload());
});

let handler: ReturnType<typeof createApi> | undefined;
function getHandler() {
  if (handler) return handler;
  const config = loadConfig();
  if (getApps().length === 0) initializeApp();
  const auth = getAuth();
  const oauth = new GoogleOAuth(
    config,
    config.local
      ? async () => 'fake-client-secret'
      : secretReader(config.projectId, 'google-oauth-client-secret'),
  );
  const cipher = config.local ? localCipher() : kmsCipher(config.projectId);
  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });
  const accounts = new Accounts({ auth, db, oauth, cipher });
  handler = createApi({
    config,
    auth,
    accounts,
    oauth,
    stores: new Stores({ db, accounts, config }),
    verifyAddonToken: addonTokenVerifier(config),
    logError: (message, details) => logger.error(message, details),
  });
  return handler;
}

const first = (value: unknown) => (typeof value === 'string' ? value : undefined);

/** Every mutation goes through here (Invariant 8). The web app proxies `/api/*` to it. */
export const api = onRequest({ invoker: 'public' }, async (req, res) => {
  const response = await getHandler()({
    method: req.method,
    path: req.path,
    query: Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, first(v)])),
    headers: {
      cookie: req.headers.cookie,
      authorization: req.headers.authorization,
      'x-stockbox-surface': first(req.headers['x-stockbox-surface']),
    },
    body: req.body as unknown,
  });
  res.status(response.status).set({
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    ...response.headers,
  });
  if (response.cookies?.length) res.set('Set-Cookie', response.cookies);
  if (response.body === undefined) res.end();
  else res.json(response.body);
});
