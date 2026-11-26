import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { writeLimiter } from '../../middlewares/rateLimit.js';
import { sendResponse } from '../../shared/response.js';
import { escapeRegex, objectId, oneOf, optOneOf, optStr, paging } from '../../shared/validate.js';
import { userCountsByRole } from '../../shared/users.js';
import { stationService } from '../station/station.service.js';
import { Train, TRAIN_STATUS, trainService } from '../train/index.js';
import { BOOKING_STATUS, Booking, bookingService } from '../booking/index.js';
import { userService } from '../user/user.service.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('admin'));

// ---- Stats ----
adminRouter.get('/stats', async (_req, res) => {
  const [users, trains, sales, pending] = await Promise.all([
    userCountsByRole(),
    Train.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    bookingService.stats(),
    Booking.countDocuments({ status: 'pending' }),
  ]);
  const byStatus = Object.fromEntries(trains.map((t) => [t._id, t.n]));
  sendResponse(res, {
    data: {
      users: { ...users, total: Object.values(users).reduce((a, b) => a + b, 0) },
      trains: { ...byStatus, total: trains.reduce((a, t) => a + t.n, 0) },
      ...sales,
      pendingBookings: pending,
    },
  });
});

// ---- Stations ----
adminRouter.post('/stations', writeLimiter, async (req, res) => {
  sendResponse(res, { status: 201, message: 'Station created', data: await stationService.create(req.body ?? {}) });
});
adminRouter.patch('/stations/:id', writeLimiter, async (req, res) => {
  sendResponse(res, { message: 'Station updated', data: await stationService.update(objectId(req.params.id), req.body ?? {}) });
});
adminRouter.delete('/stations/:id', writeLimiter, async (req, res) => {
  await stationService.remove(objectId(req.params.id));
  sendResponse(res, { message: 'Station deleted' });
});

// ---- Train moderation ----
adminRouter.get('/trains', async (req, res) => {
  const status = optOneOf(req.query.status, 'status', TRAIN_STATUS);
  const q = optStr(req.query.q, 'Search', { max: 60 });
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (q) filter.$or = [{ name: { $regex: escapeRegex(q), $options: 'i' } }, { number: { $regex: escapeRegex(q), $options: 'i' } }];
  const { items, meta } = await trainService.list(filter, paging(req.query, 50));
  sendResponse(res, { data: items, meta });
});

// "Unpublish" sends a train back to pending.
adminRouter.patch('/trains/:id/status', writeLimiter, async (req, res) => {
  const status = oneOf(req.body?.status, 'status', TRAIN_STATUS);
  sendResponse(res, { message: `Train ${status}`, data: await trainService.setStatus(objectId(req.params.id), status) });
});

// ---- Users ----
adminRouter.get('/users', async (req, res) => {
  const { items, meta } = await userService.list(req.query, paging(req.query, 50));
  sendResponse(res, { data: items, meta });
});

adminRouter.patch('/users/:id/role', writeLimiter, async (req, res) => {
  const data = await userService.setRole(req.user!.id, objectId(req.params.id), req.body?.role);
  sendResponse(res, { message: `Role changed to ${data.role}`, data });
});

// ---- Bookings ----
adminRouter.get('/bookings', async (req, res) => {
  const status = optOneOf(req.query.status, 'status', BOOKING_STATUS);
  const q = optStr(req.query.q, 'Search', { max: 64 });
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (q) filter.$or = [{ pnr: q.toUpperCase() }, { tranId: q }];
  const { items, meta } = await bookingService.list(filter, paging(req.query, 50), true);
  sendResponse(res, { data: items, meta });
});

adminRouter.patch('/bookings/:id/cancel', writeLimiter, async (req, res) => {
  await bookingService.adminCancel(objectId(req.params.id));
  sendResponse(res, { message: 'Booking cancelled and seats released' });
});
