import type { RequestHandler } from 'express';
import { stripMongoOperators } from '../shared/sanitize.js';

export const sanitizeInput: RequestHandler = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') req.body = stripMongoOperators(req.body);
  // req.params is a plain assignable property in Express 5; req.query is read-only and is validated per route (non-string values are rejected).
  req.params = stripMongoOperators(req.params);
  next();
};
