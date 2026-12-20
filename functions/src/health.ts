import { SCHEMA_VERSION } from '@stockbox/contract';

/** Liveness payload. Contains no business data (Invariant 2). */
export function healthPayload(now: Date = new Date()) {
  return {
    ok: true,
    service: 'stockbox-functions',
    schemaVersion: SCHEMA_VERSION,
    time: now.toISOString(),
  };
}
