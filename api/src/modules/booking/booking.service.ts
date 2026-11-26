import { ObjectId, type Document, type Filter } from 'mongodb';
import { populate } from '../../config/db.js';
import { AppError } from '../../shared/errors.js';
import { array, int, obj, objectId, optOneOf, pageMeta, str } from '../../shared/validate.js';
import { findUsersByIds } from '../../shared/users.js';
import { Trip } from '../trip/trip.model.js';
import { Train } from '../train/train.model.js';
import { populateStations } from '../station/station.model.js';
import { sslcommerz } from '../payment/sslcommerz.service.js';
import { newTranId } from '../payment/payment.utils.js';
import { getAllCoachesForTrip } from '../../shared/coaches.js';
import { Booking, BOOKING_STATUS, HIDE_GATEWAY, type BookingDoc } from './booking.model.js';

type Paging = { page: number; limit: number; skip: number };

/** Embeds each booking's trip, that trip's train and its stations. */
async function withTrip(bookings: Document[]) {
  const trips = await populate(bookings, ['tripId'], 'trips', { trainId: 1, date: 1, departAt: 1, arriveAt: 1, status: 1 });
  await populateStations(await populate(trips, ['trainId'], 'trains', { name: 1, number: 1, fromStationId: 1, toStationId: 1 }));
}

/** Gives held seats back. Called once per booking leaving `pending` (guarded by the status update that precedes it). */
export const releaseSeats = (b: { tripId: ObjectId; className: string; quantity: number; seats?: string[] }) => {
  const update: Document = { $inc: { 'classes.$.seatsLeft': b.quantity }, $set: { updatedAt: new Date() } };
  if (b.seats && b.seats.length > 0) {
    update.$pull = { bookedSeats: { $in: b.seats } };
  }
  return Trip.updateOne({ _id: b.tripId, 'classes.name': b.className }, update);
};

function parse(b: Record<string, unknown>) {
  const quantity = int(b.quantity, 'Number of seats', { min: 1, max: 4 });
  const coach = typeof b.coach === 'string' && b.coach.trim() ? b.coach.trim().toUpperCase() : undefined;
  let seats: string[] | undefined;
  if (Array.isArray(b.seats) && b.seats.length > 0) {
    seats = b.seats.map((s, i) => str(s, `Seat ${i + 1}`, { min: 1, max: 20 }).toUpperCase());
    if (seats.length !== quantity) {
      throw new AppError(400, `Selected ${seats.length} seat(s) but requested ${quantity} passenger(s)`, 'VALIDATION');
    }
    const unique = new Set(seats);
    if (unique.size !== seats.length) {
      throw new AppError(400, 'Duplicate seats selected', 'VALIDATION');
    }
  }

  const passengers = array(b.passengers, 'Passengers', { min: quantity, max: quantity }).map((p, i) => {
    const o = obj(p, `Passenger ${i + 1}`);
    const seatVal = seats?.[i];
    const passengerCoach = typeof o.coach === 'string' && o.coach.trim()
      ? o.coach.trim().toUpperCase()
      : (seatVal ? seatVal.split('-')[0] : coach);
    const passengerSeat = typeof o.seat === 'string' && o.seat.trim()
      ? o.seat.trim().toUpperCase()
      : seatVal;
    return {
      name: str(o.name, `Passenger ${i + 1} name`, { min: 2, max: 60 }),
      age: int(o.age, `Passenger ${i + 1} age`, { min: 1, max: 120 }),
      coach: passengerCoach,
      seat: passengerSeat,
    };
  });
  // Any fare/total in the body is ignored: price always comes from the trip.
  return {
    tripId: new ObjectId(objectId(b.tripId, 'Trip')),
    className: str(b.className, 'Class', { max: 30 }),
    quantity,
    coach,
    seats,
    passengers,
  };
}

/** Explains why the atomic reservation matched nothing. Read-only; the decision was already made atomically. */
async function whyNotReserved(tripId: ObjectId, className: string, qty: number, requestedSeats?: string[]): Promise<never> {
  const trip = await Trip.findOne({ _id: tripId });
  if (!trip) throw new AppError(404, 'Trip not found', 'NOT_FOUND');
  if (trip.status !== 'scheduled') throw new AppError(409, 'This trip has been cancelled', 'TRIP_CANCELLED');
  if (trip.departAt <= new Date()) throw new AppError(409, 'This trip has already departed', 'TRIP_DEPARTED');
  if (requestedSeats && requestedSeats.length > 0) {
    const alreadyTaken = requestedSeats.filter((s) => (trip as { bookedSeats?: string[] }).bookedSeats?.includes(s));
    if (alreadyTaken.length > 0) {
      throw new AppError(409, `Seat(s) ${alreadyTaken.join(', ')} are already booked. Please choose other seats.`, 'SEATS_ALREADY_BOOKED');
    }
  }
  const cls = trip.classes.find((c) => c.name === className);
  if (!cls) throw new AppError(400, 'Class not available on this trip', 'VALIDATION');
  throw new AppError(409, cls.seatsLeft === 0 ? `${className} is sold out` : `Only ${cls.seatsLeft} seat(s) left in ${className}`, 'NOT_ENOUGH_SEATS', { seatsLeft: Math.max(0, cls.seatsLeft) });
}

export const bookingService = {
  /**
   * Reserve seats, create a pending booking, then open a gateway session.
   * The availability check, seat conflict check, and decrement are ONE findOneAndUpdate,
   * so two buyers can never both book the same seat.
   */
  async create(user: Express.AuthUser & { phone?: string }, body: Record<string, unknown>) {
    const input = parse(body);

    const trip = await Trip.findOne({ _id: input.tripId }, { projection: { trainId: 1, bookedSeats: 1, classes: 1 } });
    if (!trip) throw new AppError(404, 'Trip not found', 'NOT_FOUND');
    const train = await Train.findOne({ _id: trip.trainId }, { projection: { status: 1, name: 1, number: 1 } });
    if (train?.status !== 'published') throw new AppError(409, 'This train is not open for booking', 'TRAIN_UNAVAILABLE');

    // Auto-allocate if seats are not specified (e.g. legacy test calls)
    let selectedSeats = input.seats;
    let selectedCoach = input.coach;

    if (!selectedSeats || selectedSeats.length === 0) {
      const coaches = getAllCoachesForTrip(trip.classes, (trip as { bookedSeats?: string[] }).bookedSeats || [], input.className);
      const available: { id: string; coach: string }[] = [];
      for (const c of coaches) {
        for (const s of c.seats) {
          if (!s.booked) available.push({ id: s.id, coach: c.name });
        }
      }
      if (available.length < input.quantity) {
        throw new AppError(409, `Only ${available.length} seats available in ${input.className}`, 'NOT_ENOUGH_SEATS');
      }
      selectedSeats = available.slice(0, input.quantity).map((s) => s.id);
      selectedCoach = available[0]?.coach;
      input.passengers.forEach((p, i) => {
        p.coach = p.coach || available[i]?.coach;
        p.seat = p.seat || available[i]?.id;
      });
    }

    const reserved = await Trip.findOneAndUpdate(
      {
        _id: input.tripId,
        status: 'scheduled',
        departAt: { $gt: new Date() },
        classes: { $elemMatch: { name: input.className, seatsLeft: { $gte: input.quantity } } },
        bookedSeats: { $nin: selectedSeats },
      },
      {
        $inc: { 'classes.$.seatsLeft': -input.quantity },
        $push: { bookedSeats: { $each: selectedSeats } },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: 'after' },
    );
    if (!reserved) return whyNotReserved(input.tripId, input.className, input.quantity, selectedSeats);

    const fare = reserved.classes.find((c) => c.name === input.className)!.fare;
    const now = new Date();
    const booking: BookingDoc = {
      _id: new ObjectId(),
      ...input,
      coach: selectedCoach || (selectedSeats[0] ? selectedSeats[0].split('-')[0] : undefined),
      seats: selectedSeats,
      userId: user.id,
      total: fare * input.quantity,
      tranId: newTranId(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    try {
      await Booking.insertOne(booking);
    } catch (e) {
      await releaseSeats({ ...input, seats: selectedSeats });
      throw e;
    }

    try {
      const gatewayUrl = await sslcommerz.initSession({
        tranId: booking.tranId,
        amount: booking.total,
        productName: `${train.name} (${train.number}) - ${input.quantity} x ${input.className} (${selectedSeats.join(', ')})`,
        customer: { name: user.name, email: user.email, phone: user.phone },
      });
      return { bookingId: String(booking._id), tranId: booking.tranId, total: booking.total, gatewayUrl };
    } catch (e) {
      const r = await Booking.updateOne({ _id: booking._id, status: 'pending' }, { $set: { status: 'failed', updatedAt: new Date() } });
      if (r.modifiedCount) await releaseSeats(booking);
      throw e;
    }
  },

  async list(filter: Filter<BookingDoc>, p: Paging, withUser = false) {
    const [items, total] = await Promise.all([
      Booking.find(filter, HIDE_GATEWAY).sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).toArray(),
      Booking.countDocuments(filter),
    ]);
    await withTrip(items);
    const users = withUser ? await findUsersByIds(items.map((b) => b.userId)) : new Map();
    return { items: items.map((b) => (withUser ? { ...b, user: users.get(b.userId) ?? null } : b)), meta: pageMeta(p, total) };
  },

  mine: (user: Express.AuthUser, q: Record<string, unknown>, p: Paging) => {
    const status = optOneOf(q.status, 'status', BOOKING_STATUS);
    return bookingService.list({ userId: user.id, ...(status && { status }) }, p);
  },

  /** Owner or admin. This is the ticket. */
  async get(user: Express.AuthUser, filter: { _id: string } | { tranId: string }) {
    const b = await Booking.findOne('_id' in filter ? { _id: new ObjectId(filter._id) } : filter, HIDE_GATEWAY);
    if (!b) throw new AppError(404, 'Booking not found', 'NOT_FOUND');
    if (b.userId !== user.id && user.role !== 'admin') throw new AppError(403, 'Not your booking', 'FORBIDDEN');
    await withTrip([b]);
    return b;
  },

  /** Admin: release seats held by an abandoned pending booking. */
  async adminCancel(id: string) {
    const b = await Booking.findOneAndUpdate({ _id: new ObjectId(id), status: 'pending' }, { $set: { status: 'cancelled', updatedAt: new Date() } });
    if (!b) throw new AppError(409, 'Only pending bookings can be cancelled', 'INVALID_STATE');
    await releaseSeats(b);
  },

  async stats(trainIds?: ObjectId[]) {
    const match: Filter<BookingDoc> = { status: 'paid' };
    if (trainIds) match.tripId = { $in: await Trip.distinct('_id', { trainId: { $in: trainIds } }) };
    const [r] = await Booking.aggregate<{ bookings: number; seats: number; revenue: number }>([
      { $match: match },
      { $group: { _id: null, bookings: { $sum: 1 }, seats: { $sum: '$quantity' }, revenue: { $sum: '$total' } } },
    ]).toArray();
    return { paidBookings: r?.bookings ?? 0, seatsSold: r?.seats ?? 0, revenue: r?.revenue ?? 0 };
  },
};
