import type { RequestHandler } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { ObjectId } from 'mongodb';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../shared/errors.js';
import { isId } from '../shared/validate.js';

type Role = Express.AuthUser['role'];

// Created once: jose caches and rotates keys itself.
const jwks = createRemoteJWKSet(new URL(env.AUTH_JWKS_URL));

/**
 * Better Auth runs in the web app. Here we verify its JWT, then re-read the user
 * from the shared `user` collection so role changes and bans apply immediately
 * (the token itself lives up to 15 min).
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new AppError(401, 'Not authenticated', 'UNAUTHENTICATED');

  let sub: string | undefined;
  try {
    ({ payload: { sub } } = await jwtVerify(token, jwks, { issuer: env.AUTH_ISSUER, audience: env.AUTH_ISSUER }));
  } catch {
    throw new AppError(401, 'Invalid or expired token', 'UNAUTHENTICATED');
  }
  if (!isId(sub)) throw new AppError(401, 'Invalid token', 'UNAUTHENTICATED');

  const user = await db
    .collection('user')
    .findOne({ _id: new ObjectId(sub) }, { projection: { name: 1, email: 1, role: 1, banned: 1 } });
  if (!user) throw new AppError(401, 'User not found', 'UNAUTHENTICATED');
  if (user.banned) throw new AppError(403, 'Account suspended', 'BANNED');

  req.user = { id: sub, email: user.email, name: user.name, role: (user.role ?? 'passenger') as Role };
  next();
};

/**
 * Optional auth: if valid token is provided, sets req.user.
 * Otherwise allows the request to continue unauthenticated.
 */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return next();

  try {
    const { payload: { sub } } = await jwtVerify(token, jwks, { issuer: env.AUTH_ISSUER, audience: env.AUTH_ISSUER });
    if (isId(sub)) {
      const user = await db
        .collection('user')
        .findOne({ _id: new ObjectId(sub) }, { projection: { name: 1, email: 1, role: 1, banned: 1 } });
      if (user && !user.banned) {
        req.user = { id: sub, email: user.email, name: user.name, role: (user.role ?? 'passenger') as Role };
      }
    }
  } catch {
    // Ignore invalid token for optional auth
  }
  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw new AppError(403, 'Forbidden', 'FORBIDDEN');
    next();
  };
