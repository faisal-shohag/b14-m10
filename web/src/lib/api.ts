const API = process.env.NEXT_PUBLIC_API_URL;

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: { page: number; limit: number; total: number; pages: number } & Record<string, unknown>;
}

export const API_BASE = `${API}/api/v1`;

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Thin fetch wrapper for the Express API. Pass a JWT for protected routes. Body may be JSON-able or FormData. Throws ApiError. */
export async function api<T>(
  path: string,
  { method = 'GET', body, token }: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<Envelope<T>> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    cache: 'no-store',
    headers: {
      ...(body !== undefined && !isForm && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !json?.success) throw new ApiError(json?.message ?? `Request failed (${res.status})`, res.status);
  return json;
}
