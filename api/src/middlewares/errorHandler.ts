import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../shared/errors.js';
import { logEvent } from '../shared/logger.js';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ success: false, message: 'Not found', data: null });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const send = (status: number, message: string, meta: Record<string, unknown>) =>
    res.status(status).json({ success: false, message, data: null, meta: { ...meta, requestId: req.id } });

  if (err instanceof AppError) return void send(err.status, err.message, { code: err.code, details: err.details });

  const e = err as { type?: string; name?: string; message?: string; code?: number };
  if (e.code === 11000) return void send(409, 'Already exists', { code: 'CONFLICT' });
  if (e.type === 'entity.parse.failed') return void send(400, 'Malformed request body', { code: 'BAD_REQUEST' });
  if (e.type === 'entity.too.large') return void send(413, 'Request body too large', { code: 'TOO_LARGE' });

  // Never leak internals to the client; the request id links the response to this log line.
  logEvent('error', 'unhandled', { id: req.id, name: e.name, message: e.message, stack: (err as Error)?.stack });
  send(500, 'Internal server error', { code: 'INTERNAL' });
};
