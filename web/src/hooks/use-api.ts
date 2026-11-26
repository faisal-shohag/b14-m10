'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { getTokenFromClient } from '@/lib/get-token';

interface Loaded<T> { path: string; tick: number; data: T | null; meta?: Record<string, unknown>; error: string }

/** Session gone (401): send the user to log in and come back here afterwards. */
function handleAuthError(e: unknown) {
  if (e instanceof ApiError && e.status === 401 && typeof window !== 'undefined') {
    // Plain function outside React (no router); a full navigation also drops stale client state.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }
}

/** Authenticated mutation/GET from a client component. Redirects to login on 401, rethrows otherwise. */
export async function callApi<T>(path: string, opts: { method?: string; body?: unknown } = {}) {
  try {
    return await api<T>(path, { ...opts, token: await getTokenFromClient() });
  } catch (e) {
    handleAuthError(e);
    throw e;
  }
}

/**
 * GET an API path from a client component (token attached when signed in).
 * Refetches when `path` changes or `reload()` is called. Pass null to skip. `loading` is derived.
 */
export function useApi<T>(path: string | null) {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<Loaded<T> | null>(null);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    (async () => {
      let next: Loaded<T>;
      try {
        const res = await callApi<T>(path);
        next = { path, tick, data: res.data, meta: res.meta, error: '' };
      } catch (e) {
        next = { path, tick, data: null, error: e instanceof Error ? e.message : 'Failed to load' };
      }
      if (!cancelled) setResult(next);
    })();
    return () => { cancelled = true; };
  }, [path, tick]);

  const current = result && result.path === path ? result : null;
  return {
    data: current?.data ?? null,
    meta: current?.meta as { page: number; limit: number; total: number; pages: number } | undefined,
    error: current?.error ?? '',
    loading: !!path && (!current || current.tick !== tick),
    reload: async () => { setTick((t) => t + 1); },
  };
}
