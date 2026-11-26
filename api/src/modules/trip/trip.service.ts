import { ObjectId, type Document, type Filter } from 'mongodb';
import { populate } from '../../config/db.js';
import { AppError } from '../../shared/errors.js';
import { day, objectId, oneOf, optStr, pageMeta } from '../../shared/validate.js';
import { daysBetween, addDays, serviceToday, tripTimes } from '../../shared/time.js';
import { Train, type TrainDoc } from '../train/train.model.js';
import { populateStations } from '../station/station.model.js';
import { Booking } from '../booking/booking.model.js';
import { assertCanManage } from '../access.js';
import { getAllCoachesForTrip } from '../../shared/coaches.js';
import { Trip, type TripDoc } from './trip.model.js';

type Paging = { page: number; limit: number; skip: number };
const MAX_RANGE_DAYS = 60;
const TRAIN_FIELDS = { name: 1, number: 1, fromStationId: 1, toStationId: 1, departTime: 1, arriveTime: 1, status: 1, operatorId: 1 };

/** Embeds each trip's train and its stations. */
async function withTrain(trips: Document[]) {
  await populateStations(await populate(trips, ['trainId'], 'trains', TRAIN_FIELDS));
}

/** Paid seats and revenue per trip. */
async function salesByTrip(tripIds: ObjectId[]) {
  const rows = await Booking.aggregate<{ _id: ObjectId; seats: number; revenue: number }>([
    { $match: { tripId: { $in: tripIds }, status: 'paid' } },
    { $group: { _id: '$tripId', seats: { $sum: '$quantity' }, revenue: { $sum: '$total' } } },
  ]).toArray();
  return new Map(rows.map((r) => [String(r._id), r]));
}

export const tripService = {
  /** One trip per day in [from, to]. Days that already have a trip are skipped (unique trainId+date). */
  async generate(user: Express.AuthUser, trainId: string, b: Record<string, unknown>) {
    const train = await Train.findOne({ _id: new ObjectId(trainId) });
    assertCanManage(train, user);
    if (train!.status === 'rejected') throw new AppError(409, 'Rejected trains cannot run trips', 'INVALID_STATE');

    const from = day(b.from, 'Start date');
    const to = day(b.to, 'End date');
    const span = daysBetween(from, to);
    if (from < serviceToday()) throw new AppError(400, 'Start date cannot be in the past', 'VALIDATION');
    if (span < 0) throw new AppError(400, 'End date must be on or after start date', 'VALIDATION');
    if (span >= MAX_RANGE_DAYS) throw new AppError(400, `Generate at most ${MAX_RANGE_DAYS} days at a time`, 'VALIDATION');

    const classes = train!.classes.map((c) => ({ name: c.name, fare: c.fare, totalSeats: c.totalSeats, seatsLeft: c.totalSeats }));
    const now = new Date();
    const ops = Array.from({ length: span + 1 }, (_, i) => {
      const date = addDays(from, i);
      return {
        updateOne: {
          filter: { trainId: train!._id, date },
          update: { $setOnInsert: { trainId: train!._id, date, ...tripTimes(date, train!.departTime, train!.arriveTime), classes, bookedSeats: [], status: 'scheduled' as const, createdAt: now, updatedAt: now } },
          upsert: true,
        },
      };
    });
    const r = await Trip.bulkWrite(ops, { ordered: false });
    return { created: r.upsertedCount, skipped: ops.length - r.upsertedCount };
  },

  /** Only when no one has paid. Pending (unpaid) holds on the trip are cancelled with it. */
  async cancel(user: Express.AuthUser, tripId: string) {
    const trip = await Trip.findOne({ _id: new ObjectId(tripId) });
    if (!trip) throw new AppError(404, 'Trip not found', 'NOT_FOUND');
    assertCanManage(await Train.findOne({ _id: trip.trainId }, { projection: { operatorId: 1 } }), user);
    if (await Booking.findOne({ tripId: trip._id, status: 'paid' }, { projection: { _id: 1 } })) {
      throw new AppError(409, 'Trip has paid bookings and cannot be cancelled', 'HAS_BOOKINGS');
    }
    const r = await Trip.updateOne({ _id: trip._id, status: 'scheduled' }, { $set: { status: 'cancelled', updatedAt: new Date() } });
    if (r.modifiedCount === 0) throw new AppError(409, 'Trip is already cancelled', 'INVALID_STATE');
    await Booking.updateMany({ tripId: trip._id, status: 'pending' }, { $set: { status: 'cancelled', updatedAt: new Date() } });
  },

  /** Trips of trains the user operates, with seats sold and revenue per trip. */
  async mine(user: Express.AuthUser, q: Record<string, unknown>, p: Paging) {
    const when = q.when === undefined ? 'upcoming' : oneOf(q.when, 'when', ['upcoming', 'past', 'all'] as const);
    const trainId = optStr(q.trainId, 'trainId');
    const trainFilter: Filter<TrainDoc> = { operatorId: user.id };
    if (trainId) trainFilter._id = new ObjectId(objectId(trainId, 'trainId'));
    const trainIds = await Train.distinct('_id', trainFilter);

    const filter: Filter<TripDoc> = { trainId: { $in: trainIds } };
    if (when === 'upcoming') filter.departAt = { $gt: new Date() };
    if (when === 'past') filter.departAt = { $lte: new Date() };

    const [items, total] = await Promise.all([
      Trip.find(filter).sort({ departAt: when === 'past' ? -1 : 1 }).skip(p.skip).limit(p.limit).toArray(),
      Trip.countDocuments(filter),
    ]);
    const sales = await salesByTrip(items.map((t) => t._id));
    await withTrain(items);
    return {
      items: items.map((t) => ({ ...t, seatsSold: sales.get(String(t._id))?.seats ?? 0, revenue: sales.get(String(t._id))?.revenue ?? 0 })),
      meta: pageMeta(p, total),
    };
  },

  /**
   * Public search: published trains on the route, then their trips on that day that have not departed.
   * shortcut: sorts in memory; fine for tens of trains per route/day, move to an aggregation if that grows.
   */
  async search(q: Record<string, unknown>, p: Paging) {
    const from = objectId(q.from, 'From station');
    const to = objectId(q.to, 'To station');
    if (from === to) throw new AppError(400, 'From and to station must be different', 'VALIDATION');
    const date = day(q.date, 'Date');
    const cls = optStr(q.class, 'Class', { max: 30 });
    const sort = q.sort === undefined ? 'departure' : oneOf(q.sort, 'sort', ['departure', 'fare'] as const);

    const trainIds = await Train.distinct('_id', { fromStationId: new ObjectId(from), toStationId: new ObjectId(to), status: 'published' });
    const filter: Filter<TripDoc> = { trainId: { $in: trainIds }, date, status: 'scheduled', departAt: { $gt: new Date() } };
    if (cls) filter['classes.name'] = cls;

    const all = await Trip.find(filter).limit(500).toArray();
    const fareOf = (t: (typeof all)[number]) => Math.min(...t.classes.filter((c) => !cls || c.name === cls).map((c) => c.fare));
    all.sort((a, b) => (sort === 'fare' ? fareOf(a) - fareOf(b) : 0) || a.departAt.getTime() - b.departAt.getTime());
    const items = all.slice(p.skip, p.skip + p.limit);
    await withTrain(items);
    return { items, meta: pageMeta(p, all.length) };
  },

  /** Public trip detail; unpublished trains stay hidden. */
  async get(id: string) {
    const trip = await Trip.findOne({ _id: new ObjectId(id) });
    if (trip) await withTrain([trip]);
    const train = trip?.trainId as unknown as { status?: string } | undefined;
    if (!trip || train?.status !== 'published') throw new AppError(404, 'Trip not found', 'NOT_FOUND');
    return {
      ...trip,
      bookedSeats: trip.bookedSeats ?? [],
      bookable: trip.status === 'scheduled' && trip.departAt > new Date(),
    };
  },

  /** Public coach and seat layout with live booked status. */
  async getSeats(id: string, className?: string) {
    const trip = await Trip.findOne({ _id: new ObjectId(id) });
    if (trip) await withTrain([trip]);
    const train = trip?.trainId as unknown as { status?: string } | undefined;
    if (!trip || train?.status !== 'published') throw new AppError(404, 'Trip not found', 'NOT_FOUND');
    const bookedSeats = trip.bookedSeats ?? [];
    const coaches = getAllCoachesForTrip(trip.classes, bookedSeats, className);
    return {
      tripId: String(trip._id),
      className,
      bookedSeats,
      coaches,
    };
  },
};
