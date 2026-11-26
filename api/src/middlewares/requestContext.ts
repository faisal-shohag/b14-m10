import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { logEvent } from '../shared/logger.js';

const SAFE_ID = /^[A-Za-z0-9._-]{8,64}$/;

/** Gives every request an id (reusing a sane inbound X-Request-Id), echoes it, and logs one line per request. */
export const requestContext: RequestHandler = (req, res, next) => {
  const inbound = req.headers['x-request-id'];
  req.id = typeof inbound === 'string' && SAFE_ID.test(inbound) ? inbound : randomUUID();
  res.setHeader('X-Request-Id', req.id);
  const start = Date.now();
  res.on('finish', () => {
    // Path only: query strings can carry tokens/ids.
    if (req.path === '/api/v1/health') return;
    logEvent(res.statusCode >= 500 ? 'error' : 'info', 'http', {
      id: req.id,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      ms: Date.now() - start,
      user: req.user?.id,
    });
  });
  next();
};
