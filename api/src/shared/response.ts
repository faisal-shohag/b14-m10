import type { Response } from 'express';

export const sendResponse = <T>(
  res: Response,
  { status = 200, message = 'OK', data = null, meta }: { status?: number; message?: string; data?: T | null; meta?: object },
) => res.status(status).json({ success: status < 400, message, data, meta });
