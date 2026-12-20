import { describe, expect, it, vi } from 'vitest';
import { createFlags, envKey, type FlagDocument } from './index';

const fixed = (doc: FlagDocument | undefined) => vi.fn(async () => doc);

describe('flags', () => {
  it('fails closed: unknown or missing flags are off', async () => {
    const flags = createFlags({ source: fixed(undefined) });
    expect(await flags.isEnabled('assistant.enabled')).toBe(false);
  });

  it('reads global flags', async () => {
    const flags = createFlags({ source: fixed({ 'assistant.enabled': true }) });
    expect(await flags.isEnabled('assistant.enabled')).toBe(true);
    expect(await flags.isEnabled('billing.enabled')).toBe(false);
  });

  it('only accepts literal true (a string "true" in Firestore does not enable)', async () => {
    const flags = createFlags({ source: fixed({ 'kasir.enabled': 'true' }) });
    expect(await flags.isEnabled('kasir.enabled')).toBe(false);
  });

  it('per-tenant kill switch turns a feature off for one database only', async () => {
    const flags = createFlags({
      source: fixed({
        'whatsapp.unofficial.enabled': true,
        tenants: { db_a: { 'whatsapp.unofficial.enabled': false } },
      }),
    });
    expect(await flags.isEnabled('whatsapp.unofficial.enabled', { dbId: 'db_a' })).toBe(false);
    expect(await flags.isEnabled('whatsapp.unofficial.enabled', { dbId: 'db_b' })).toBe(true);
  });

  it('a tenant entry cannot enable a globally disabled feature', async () => {
    const flags = createFlags({
      source: fixed({ tenants: { db_a: { 'whatsapp.unofficial.enabled': true } } }),
    });
    expect(await flags.isEnabled('whatsapp.unofficial.enabled', { dbId: 'db_a' })).toBe(false);
  });

  it('environment overrides win', async () => {
    const flags = createFlags({
      source: fixed({ 'billing.enabled': true }),
      env: { [envKey('billing.enabled')]: 'false', FLAG_ASSISTANT_AGENT_LOOP_ENABLED: 'true' },
    });
    expect(envKey('assistant.agentLoop.enabled')).toBe('FLAG_ASSISTANT_AGENT_LOOP_ENABLED');
    expect(await flags.isEnabled('billing.enabled')).toBe(false);
    expect(await flags.isEnabled('assistant.agentLoop.enabled')).toBe(true);
  });

  it('caches for ttlMs and refreshes afterwards', async () => {
    let t = 0;
    const source = vi
      .fn<() => Promise<FlagDocument>>()
      .mockResolvedValueOnce({ 'kasir.enabled': true })
      .mockResolvedValueOnce({ 'kasir.enabled': false });
    const flags = createFlags({ source, ttlMs: 1000, now: () => t });
    expect(await flags.isEnabled('kasir.enabled')).toBe(true);
    t = 999;
    expect(await flags.isEnabled('kasir.enabled')).toBe(true);
    t = 1000;
    expect(await flags.isEnabled('kasir.enabled')).toBe(false);
    expect(source).toHaveBeenCalledTimes(2);
  });

  it('keeps last known values when the source fails, and reports the error', async () => {
    let t = 0;
    const onError = vi.fn();
    const source = vi
      .fn<() => Promise<FlagDocument>>()
      .mockResolvedValueOnce({ 'kasir.enabled': true })
      .mockRejectedValueOnce(new Error('firestore down'));
    const flags = createFlags({ source, ttlMs: 10, now: () => t, onError });
    expect(await flags.isEnabled('kasir.enabled')).toBe(true);
    t = 20;
    expect(await flags.isEnabled('kasir.enabled')).toBe(true);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('shares one in-flight load between concurrent reads', async () => {
    const source = fixed({ 'kasir.enabled': true });
    const flags = createFlags({ source });
    await Promise.all([flags.isEnabled('kasir.enabled'), flags.isEnabled('billing.enabled')]);
    expect(source).toHaveBeenCalledOnce();
  });
});
