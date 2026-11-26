import { ObjectId, type Filter } from 'mongodb';
import { AppError } from '../../shared/errors.js';
import { array, hhmm, int, obj, objectId, pageMeta, str } from '../../shared/validate.js';
import { findUsersByIds } from '../../shared/users.js';
import { Station, populateStations } from '../station/station.model.js';
import { Trip } from '../trip/trip.model.js';
import { Booking } from '../booking/booking.model.js';
import { assertCanManage } from '../access.js';
import { Train, TRAIN_STATUS, type TrainDoc } from './train.model.js';

async function parse(b: Record<string, unknown>) {
  const fromStationId = objectId(b.fromStationId, 'From station');
  const toStationId = objectId(b.toStationId, 'To station');
  if (fromStationId === toStationId) throw new AppError(400, 'From and to station must be different', 'VALIDATION');
  if ((await Station.countDocuments({ _id: { $in: [new ObjectId(fromStationId), new ObjectId(toStationId)] } })) !== 2) {
    throw new AppError(400, 'Station not found', 'VALIDATION');
  }
  const departTime = hhmm(b.departTime, 'Departure time');
  const arriveTime = hhmm(b.arriveTime, 'Arrival time');
  if (departTime === arriveTime) throw new AppError(400, 'Arrival time must differ from departure time', 'VALIDATION');

  const classes = array(b.classes, 'Classes', { min: 1, max: 6 }).map((c, i) => {
    const o = obj(c, `Class ${i + 1}`);
    return {
      name: str(o.name, `Class ${i + 1} name`, { max: 30 }),
      fare: int(o.fare, `Class ${i + 1} fare`, { min: 1, max: 100_000 }),
      totalSeats: int(o.totalSeats, `Class ${i + 1} seats`, { min: 1, max: 1000 }),
    };
  });
  if (new Set(classes.map((c) => c.name.toLowerCase())).size !== classes.length) {
    throw new AppError(400, 'Class names must be unique', 'VALIDATION');
  }
  return {
    name: str(b.name, 'Train name', { min: 2, max: 80 }),
    number: str(b.number, 'Train number', { max: 12 }),
    fromStationId: new ObjectId(fromStationId),
    toStationId: new ObjectId(toStationId),
    departTime,
    arriveTime,
    classes,
  };
}

/** Paid seats and revenue per train. */
async function salesByTrain(trainIds: ObjectId[]) {
  const rows = await Booking.aggregate<{ _id: ObjectId; seats: number; revenue: number }>([
    { $match: { status: 'paid' } },
    { $lookup: { from: 'trips', localField: 'tripId', foreignField: '_id', as: 'trip', pipeline: [{ $project: { trainId: 1 } }] } },
    { $unwind: '$trip' },
    { $match: { 'trip.trainId': { $in: trainIds } } },
    { $group: { _id: '$trip.trainId', seats: { $sum: '$quantity' }, revenue: { $sum: '$total' } } },
  ]).toArray();
  return new Map(rows.map((r) => [String(r._id), r]));
}

export const trainService = {
  async create(user: Express.AuthUser, b: Record<string, unknown>) {
    const input = await parse(b);
    const now = new Date();
    const train: TrainDoc = { _id: new ObjectId(), ...input, operatorId: user.id, status: 'pending', createdAt: now, updatedAt: now };
    await Train.insertOne(train);
    return train;
  },

  async get(user: Express.AuthUser, id: string) {
    const t = await Train.findOne({ _id: new ObjectId(id) });
    assertCanManage(t, user);
    await populateStations([t!]);
    return t;
  },

  /** Any edit by an operator sends the train back to moderation. Existing trips keep their own fare/seat snapshot. */
  async update(user: Express.AuthUser, id: string, b: Record<string, unknown>) {
    const _id = new ObjectId(id);
    assertCanManage(await Train.findOne({ _id }), user);
    const set: Partial<TrainDoc> = { ...(await parse(b)), updatedAt: new Date() };
    if (user.role !== 'admin') set.status = 'pending';
    return Train.findOneAndUpdate({ _id }, { $set: set }, { returnDocument: 'after' });
  },

  async remove(user: Express.AuthUser, id: string) {
    const t = await Train.findOne({ _id: new ObjectId(id) });
    assertCanManage(t, user);
    const tripIds = await Trip.distinct('_id', { trainId: t!._id });
    if (await Booking.findOne({ tripId: { $in: tripIds } }, { projection: { _id: 1 } })) {
      throw new AppError(409, 'This train has bookings and cannot be deleted', 'HAS_BOOKINGS');
    }
    await Trip.deleteMany({ trainId: t!._id });
    await Train.deleteOne({ _id: t!._id });
  },

  async list(filter: Filter<TrainDoc>, p: { page: number; limit: number; skip: number }) {
    const [items, total] = await Promise.all([
      Train.find(filter).sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).toArray(),
      Train.countDocuments(filter),
    ]);
    const ids = items.map((t) => t._id);
    const [sales, operators, tripCounts] = await Promise.all([
      salesByTrain(ids),
      findUsersByIds(items.map((t) => t.operatorId)),
      Trip.aggregate<{ _id: ObjectId; n: number }>([
        { $match: { trainId: { $in: ids }, status: 'scheduled', departAt: { $gt: new Date() } } },
        { $group: { _id: '$trainId', n: { $sum: 1 } } },
      ]).toArray(),
    ]);
    await populateStations(items);
    const upcoming = new Map(tripCounts.map((r) => [String(r._id), r.n]));
    return {
      items: items.map((t) => ({
        ...t,
        operator: operators.get(t.operatorId) ?? null,
        seatsSold: sales.get(String(t._id))?.seats ?? 0,
        revenue: sales.get(String(t._id))?.revenue ?? 0,
        upcomingTrips: upcoming.get(String(t._id)) ?? 0,
      })),
      meta: pageMeta(p, total),
    };
  },

  async setStatus(id: string, status: (typeof TRAIN_STATUS)[number]) {
    const t = await Train.findOneAndUpdate({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date() } }, { returnDocument: 'after' });
    if (!t) throw new AppError(404, 'Train not found', 'NOT_FOUND');
    return t;
  },
};
