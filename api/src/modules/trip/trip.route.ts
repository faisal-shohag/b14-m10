import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { writeLimiter } from '../../middlewares/rateLimit.js';
import { sendResponse } from '../../shared/response.js';
import { objectId, paging } from '../../shared/validate.js';
import { tripService } from './trip.service.js';

export const tripRouter = Router();

// Public
tripRouter.get('/search', async (req, res) => {
  const { items, meta } = await tripService.search(req.query, paging(req.query, 20));
  sendResponse(res, { data: items, meta });
});

// Declared before /:id so "mine" is never read as an id.
tripRouter.get('/mine', requireAuth, requireRole('operator', 'admin'), async (req, res) => {
  const { items, meta } = await tripService.mine(req.user!, req.query, paging(req.query, 50));
  sendResponse(res, { data: items, meta });
});

tripRouter.get('/:id/seats', async (req, res) => {
  sendResponse(res, {
    data: await tripService.getSeats(objectId(req.params.id), typeof req.query.class === 'string' ? req.query.class : undefined),
  });
});

tripRouter.get('/:id', async (req, res) => {
  sendResponse(res, { data: await tripService.get(objectId(req.params.id)) });
});

tripRouter.patch('/:id/cancel', requireAuth, requireRole('operator', 'admin'), writeLimiter, async (req, res) => {
  await tripService.cancel(req.user!, objectId(req.params.id));
  sendResponse(res, { message: 'Trip cancelled' });
});
