/**
 * Defence in depth against NoSQL operator injection ({"email": {"$ne": null}}).
 * Route validators reject unexpected shapes; this strips operator-like keys before anything else sees them.
 * (express-mongo-sanitize is not used: it assigns req.query, which is read-only in Express 5.)
 */
export function stripMongoOperators<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripMongoOperators) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      out[k] = stripMongoOperators(v);
    }
    return out as T;
  }
  return value;
}
