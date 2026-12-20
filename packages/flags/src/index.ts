/**
 * Feature flags and kill switches.
 *
 * Source of truth: Firestore document `config/flags` (read through an injected `FlagSource`, so this
 * package has no Firebase dependency). Shape:
 *   { "whatsapp.unofficial.enabled": true, "tenants": { "<dbId>": { "whatsapp.unofficial.enabled": false } } }
 *
 * Rules:
 * - Fail closed: every flag defaults to `false`; if the source has never loaded, defaults apply.
 * - A tenant entry can only switch a feature OFF for that database (per-tenant kill switch); it can
 *   never enable a feature that is globally off.
 * - Environment overrides win (tests, local dev): `FLAG_WHATSAPP_UNOFFICIAL_ENABLED=true`.
 */
export const FLAG_NAMES = [
  'assistant.enabled',
  'assistant.agentLoop.enabled',
  'billing.enabled',
  'kasir.enabled',
  'payments.qris.enabled',
  'whatsapp.official.enabled',
  'whatsapp.unofficial.enabled',
] as const;
export type FlagName = (typeof FLAG_NAMES)[number];

export interface FlagDocument {
  [flag: string]: unknown;
  tenants?: Record<string, Record<string, unknown>>;
}
export type FlagSource = () => Promise<FlagDocument | undefined>;

export interface FlagsOptions {
  source: FlagSource;
  /** Cache lifetime in ms (default 30 s). */
  ttlMs?: number;
  env?: Record<string, string | undefined>;
  now?: () => number;
  onError?: (error: unknown) => void;
}

export interface Flags {
  isEnabled(name: FlagName, scope?: { dbId?: string }): Promise<boolean>;
  /** Drops the cache so the next read hits the source. */
  invalidate(): void;
}

export const envKey = (name: FlagName) =>
  `FLAG_${name
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/\./g, '_')
    .toUpperCase()}`;

function parseEnv(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  if (/^(1|true|on|yes)$/i.test(value)) return true;
  if (/^(0|false|off|no)$/i.test(value)) return false;
  return undefined;
}

export function createFlags(options: FlagsOptions): Flags {
  const { source, ttlMs = 30_000, env = {}, now = Date.now, onError } = options;
  let cached: FlagDocument | undefined;
  let loadedAt = -Infinity;
  let inflight: Promise<FlagDocument | undefined> | undefined;

  async function load(): Promise<FlagDocument | undefined> {
    if (cached !== undefined && now() - loadedAt < ttlMs) return cached;
    inflight ??= source()
      .then((doc) => {
        cached = doc ?? {};
        loadedAt = now();
        return cached;
      })
      .catch((error: unknown) => {
        onError?.(error);
        return cached; // keep the last known values; undefined → defaults (all off)
      })
      .finally(() => {
        inflight = undefined;
      });
    return inflight;
  }

  return {
    async isEnabled(name, scope) {
      const fromEnv = parseEnv(env[envKey(name)]);
      if (fromEnv !== undefined) return fromEnv;
      const doc = await load();
      if (doc?.[name] !== true) return false;
      const tenant = scope?.dbId ? doc.tenants?.[scope.dbId] : undefined;
      return tenant?.[name] !== false;
    },
    invalidate() {
      cached = undefined;
      loadedAt = -Infinity;
    },
  };
}
