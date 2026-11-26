import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../../config/db.js';
import { requireAuth } from '../../middlewares/auth.js';
import { paymentLimiter } from '../../middlewares/rateLimit.js';
import { sendResponse } from '../../shared/response.js';
import { objectId, paging, str } from '../../shared/validate.js';
import { bookingService } from './booking.service.js';

export const bookingRouter = Router();
bookingRouter.use(requireAuth);

bookingRouter.post('/', paymentLimiter, async (req, res) => {
  // Phone helps the gateway's fraud checks; read fresh from the profile.
  const u = await db.collection('user').findOne({ _id: new ObjectId(req.user!.id) }, { projection: { phone: 1 } });
  const data = await bookingService.create({ ...req.user!, phone: u?.phone as string | undefined }, req.body ?? {});
  sendResponse(res, { status: 201, message: 'Seats held, continue to payment', data });
});

bookingRouter.get('/mine', async (req, res) => {
  const { items, meta } = await bookingService.mine(req.user!, req.query, paging(req.query, 50));
  sendResponse(res, { data: items, meta });
});

bookingRouter.get('/by-tran/:tranId', async (req, res) => {
  sendResponse(res, { data: await bookingService.get(req.user!, { tranId: str(req.params.tranId, 'tranId', { max: 64 }) }) });
});

bookingRouter.get('/:id', async (req, res) => {
  sendResponse(res, { data: await bookingService.get(req.user!, { _id: objectId(req.params.id) }) });
});
