import { setGlobalOptions } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';
import { healthPayload } from './health';

// Jakarta region by default (docs/plans Step 5.5 may override per service).
setGlobalOptions({ region: 'asia-southeast2', maxInstances: 10 });

export const health = onRequest((_req, res) => {
  res.set('Cache-Control', 'no-store').json(healthPayload());
});
