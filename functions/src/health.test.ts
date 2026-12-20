import { describe, expect, it } from 'vitest';
import { healthPayload } from './health';

describe('health', () => {
  it('reports ok with the contract schema version and no business data', () => {
    const payload = healthPayload(new Date('2026-12-21T00:00:00Z'));
    expect(payload).toEqual({
      ok: true,
      service: 'stockbox-functions',
      schemaVersion: 1,
      time: '2026-12-21T00:00:00.000Z',
    });
  });
});
