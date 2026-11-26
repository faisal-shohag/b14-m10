import { AppError } from './errors.js';

/**
 * Hand-written input checks (no schema library). Each helper returns the clean value or throws a 400.
 * Query values arrive as strings, bodies as JSON; both are accepted where it makes sense.
 */
const bad = (message: string): never => {
  throw new AppError(400, message, 'VALIDATION');
};

export function str(v: unknown, field: string, { min = 1, max = 200 }: { min?: number; max?: number } = {}): string {
  if (typeof v !== 'string') return bad(`${field} is required`);
  const s = v.trim();
  if (s.length < min) return bad(min <= 1 ? `${field} is required` : `${field} must be at least ${min} characters`);
  if (s.length > max) return bad(`${field} must be at most ${max} characters`);
  return s;
}

export const optStr = (v: unknown, field: string, o?: { min?: number; max?: number }) =>
  v === undefined || v === null || v === '' ? undefined : str(v, field, o);

export function int(v: unknown, field: string, { min = 0, max = Number.MAX_SAFE_INTEGER }: { min?: number; max?: number } = {}): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n)) return bad(`${field} must be a whole number`);
  if (n < min || n > max) return bad(`${field} must be between ${min} and ${max}`);
  return n;
}

export function oneOf<T extends string>(v: unknown, field: string, list: readonly T[]): T {
  if (typeof v !== 'string' || !(list as readonly string[]).includes(v)) return bad(`${field} must be one of: ${list.join(', ')}`);
  return v as T;
}

export const optOneOf = <T extends string>(v: unknown, field: string, list: readonly T[]) =>
  v === undefined || v === '' ? undefined : oneOf(v, field, list);

export const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);

export function objectId(v: unknown, field = 'id'): string {
  if (!isId(v)) return bad(`${field} is invalid`);
  return v;
}

/** Calendar date as YYYY-MM-DD (kept as a string: trips are keyed by local service day). */
export function day(v: unknown, field: string): string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) {
    return bad(`${field} must be a date (YYYY-MM-DD)`);
  }
  return v;
}

/** Clock time HH:mm, 24h. */
export function hhmm(v: unknown, field: string): string {
  if (typeof v !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return bad(`${field} must be a time (HH:mm)`);
  return v;
}

export function array(v: unknown, field: string, { min = 1, max = 20 }: { min?: number; max?: number } = {}): unknown[] {
  if (!Array.isArray(v)) return bad(`${field} must be a list`);
  if (v.length < min || v.length > max) return bad(`${field} must have ${min} to ${max} items`);
  return v;
}

export function obj(v: unknown, field: string): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return bad(`${field} is invalid`);
  return v as Record<string, unknown>;
}

/** ?page=&limit= with sane bounds. */
export function paging(q: Record<string, unknown>, maxLimit = 50) {
  const page = q.page === undefined ? 1 : int(q.page, 'page', { min: 1, max: 10_000 });
  const limit = q.limit === undefined ? 10 : int(q.limit, 'limit', { min: 1, max: maxLimit });
  return { page, limit, skip: (page - 1) * limit };
}

export const pageMeta = (p: { page: number; limit: number }, total: number) => ({
  page: p.page,
  limit: p.limit,
  total,
  pages: Math.max(1, Math.ceil(total / p.limit)),
});

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
