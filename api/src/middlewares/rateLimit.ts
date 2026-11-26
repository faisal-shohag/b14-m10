import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const reject = (message: string) => ({ success: false, message, data: null, meta: { code: 'RATE_LIMITED' } });
// ipKeyGenerator collapses IPv6 addresses to their /64 so one user cannot dodge limits by rotating addresses.
const byUser = (req: { user?: { id: string }; ip?: string }) => req.user?.id ?? ipKeyGenerator(req.ip ?? '');

const perUser = (limit: number, message: string) =>
  rateLimit({ windowMs: 60_000, limit, standardHeaders: 'draft-8', legacyHeaders: false, keyGenerator: byUser, message: reject(message) });

/** Per-user burst limits. Use after requireAuth so req.user is set. */
export const paymentLimiter = perUser(10, 'Too many payment attempts, slow down');
export const writeLimiter = perUser(30, 'Too many changes, slow down');

/** Chat assistant limiter: 30 requests per minute per IP / user */
export const chatLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byUser,
  message: reject('Too many chat requests. Please wait a moment before sending another message.'),
});

/** Public gateway callbacks: keyed by IP. Generous, gateway may retry. */
export const callbackLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: reject('Too many requests'),
});
