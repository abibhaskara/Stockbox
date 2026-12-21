'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from '@/components/session';

export type Answer<T> = { ok: true; data: T } | { ok: false; error: string };

/** Calls the Functions API as the signed-in person. Errors come back as a code to translate. */
export function useApi() {
  const { user } = useSession();
  return useCallback(
    async <T>(path: string, body?: object): Promise<Answer<T>> => {
      try {
        const res = await fetch(`/api${path}`, {
          method: body ? 'POST' : 'GET',
          headers: {
            Authorization: `Bearer ${await user.getIdToken()}`,
            ...(body ? { 'Content-Type': 'application/json' } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        const data = (await res.json()) as T & { error?: string };
        return res.ok ? { ok: true, data } : { ok: false, error: data.error ?? 'try_again' };
      } catch {
        return { ok: false, error: 'try_again' };
      }
    },
    [user],
  );
}

/** Reads from the owner's file through the API. Kept in memory only, for this page. */
export function useStoreData<T>(path: string) {
  const api = useApi();
  const [answer, setAnswer] = useState<{ path: string; result: Answer<T> }>();
  const latest = useRef(0);
  const load = useCallback(async () => {
    const turn = ++latest.current;
    const result = await api<T>(path);
    if (turn === latest.current) setAnswer({ path, result }); // a slow older answer never wins
  }, [api, path]);
  useEffect(() => {
    void load();
    return () => void latest.current++;
  }, [load]);
  return { result: answer?.path === path ? answer.result : undefined, reload: load };
}

export type SaveState = 'idle' | 'saving' | { error: string };

/**
 * Keep the form as it was while saving, and after an answer that got lost: it may have been saved.
 * Saving again then sends the same thing, which the backend records only once.
 */
export const isFrozen = (state: SaveState) =>
  state === 'saving' || (typeof state === 'object' && state.error === 'try_again');

/** One key per form, so sending again after a lost answer never records twice. */
export function useRequestKey() {
  const [key] = useState(() => crypto.randomUUID());
  return key;
}
