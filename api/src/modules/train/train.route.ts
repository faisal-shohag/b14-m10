import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { writeLimiter } from '../../middlewares/rateLimit.js';
import { sendResponse } from '../../shared/response.js';
import { objectId, paging } from '../../shared/validate.js';
import { tripService } from '../trip/trip.service.js';
import { trainService } from './train.service.js';

export const trainRouter = Router();
trainRouter.use(requireAuth, requireRole('operator', 'admin'));

trainRouter.get('/mine', async (req, res) => {
  const { items, meta } = await trainService.list({ operatorId: req.user!.id }, paging(req.query, 50));
  sendResponse(res, { data: items, meta });
});

trainRouter.post('/', writeLimiter, async (req, res) => {
  sendResponse(res, { status: 201, message: 'Train submitted for approval', data: await trainService.create(req.user!, req.body ?? {}) });
});

trainRouter.get('/:id', async (req, res) => {
  sendResponse(res, { data: await trainService.get(req.user!, objectId(req.params.id)) });
});

trainRouter.patch('/:id', writeLimiter, async (req, res) => {
  sendResponse(res, { message: 'Train updated', data: await trainService.update(req.user!, objectId(req.params.id), req.body ?? {}) });
});

trainRouter.delete('/:id', writeLimiter, async (req, res) => {
  await trainService.remove(req.user!, objectId(req.params.id));
  sendResponse(res, { message: 'Train deleted' });
});

trainRouter.post('/:id/trips', writeLimiter, async (req, res) => {
  const data = await tripService.generate(req.user!, objectId(req.params.id), req.body ?? {});
  sendResponse(res, { status: 201, message: `${data.created} trip(s) created`, data });
});
