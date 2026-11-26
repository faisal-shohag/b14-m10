import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../shared/errors.js';
import { sendResponse } from '../../shared/response.js';
import { objectId, pageMeta, paging } from '../../shared/validate.js';
import { assertCanManage } from '../access.js';
import { Train } from '../train/train.model.js';
import { populateStations } from '../station/station.model.js';
import { Trip } from '../trip/trip.model.js';
import { Booking, bookingService } from '../booking/index.js';

export const operatorRouter = Router();
operatorRouter.use(requireAuth, requireRole('operator', 'admin'));

/** Totals across the caller's own trains. */
operatorRouter.get('/stats', async (req, res) => {
  const trainIds = await Train.distinct('_id', { operatorId: req.user!.id });
  const [sales, trains, upcomingTrips] = await Promise.all([
    bookingService.stats(trainIds),
    Train.aggregate<{ _id: string; n: number }>([{ $match: { _id: { $in: trainIds } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    Trip.countDocuments({ trainId: { $in: trainIds }, status: 'scheduled', departAt: { $gt: new Date() } }),
  ]);
  sendResponse(res, { data: { ...sales, trains: Object.fromEntries(trains.map((t) => [t._id, t.n])), upcomingTrips } });
});

/** Paid passengers of one trip: name, age, class, PNR. */
operatorRouter.get('/trips/:id/passengers', async (req, res) => {
  const trip = await Trip.findOne({ _id: new ObjectId(objectId(req.params.id)) });
  if (!trip) throw new AppError(404, 'Trip not found', 'NOT_FOUND');
  const train = await Train.findOne({ _id: trip.trainId });
  assertCanManage(train, req.user!);
  await populateStations([train!]);

  const p = paging(req.query, 100);
  const filter = { tripId: trip._id, status: 'paid' as const };
  const [bookings, total] = await Promise.all([
    Booking.find(filter, { projection: { className: 1, quantity: 1, passengers: 1, pnr: 1, paidAt: 1, total: 1 } }).sort({ className: 1, paidAt: 1 }).skip(p.skip).limit(p.limit).toArray(),
    Booking.countDocuments(filter),
  ]);
  sendResponse(res, { data: { trip: { ...trip, trainId: train }, bookings }, meta: pageMeta(p, total) });
});
