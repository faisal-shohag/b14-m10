import { Router } from 'express';
import { sendResponse } from '../../shared/response.js';

export const healthRouter = Router();
healthRouter.get('/', (_req, res) => sendResponse(res, { message: 'ok', data: { uptime: process.uptime() } }));
