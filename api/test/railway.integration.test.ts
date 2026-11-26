import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import request from 'supertest';
import { bearer, json, startHarness, stubFetch, type Harness } from './helpers.js';

let h: Harness;
let api: ReturnType<typeof request>;
let admin: Awaited<ReturnType<Harness['makeUser']>>;
let opA: Awaited<ReturnType<Harness['makeUser']>>;
let opB: Awaited<ReturnType<Harness['makeUser']>>;
let passenger: Awaited<ReturnType<Harness['makeUser']>>;
let dhaka: string;
let ctg: string;

const V1 = '/api/v1';
const tomorrow = () => new Date(Date.now() + 6 * 3600_000 + 86_400_000).toISOString().slice(0, 10);

// Gateway stub: init always succeeds; validation echoes whatever amount the test sets.
let gatewayAmount = '0';
let restoreFetch: () => void;

before(async () => {
  h = await startHarness();
  api = request(h.app);
  [admin, opA, opB, passenger] = await Promise.all([h.makeUser('admin'), h.makeUser('operator'), h.makeUser('operator'), h.makeUser('passenger')]);
  restoreFetch = stubFetch((url) => {
    if (url.includes('/gwprocess/v4/api.php')) return json({ status: 'SUCCESS', GatewayPageURL: 'https://sandbox.sslcommerz.com/pay/x' });
    if (url.includes('validationserverAPI.php')) {
      const tran = new URL(url).searchParams.get('val_id')!.replace(/^val-/, '');
      return json({ status: 'VALID', tran_id: tran, amount: gatewayAmount, currency: 'BDT' });
    }
    return undefined;
  });
  const mk = (b: object) => api.post(`${V1}/admin/stations`).set(bearer(admin.token)).send(b);
  dhaka = (await mk({ name: 'Kamalapur', city: 'Dhaka', code: 'DHK' })).body.data._id;
  ctg = (await mk({ name: 'Chattogram', city: 'Chattogram', code: 'CTG' })).body.data._id;
});
after(async () => {
  restoreFetch();
  await h.stopAll();
});

let n = 0;
async function publishedTrip(seats: number, op = opA) {
  const train = await api.post(`${V1}/trains`).set(bearer(op.token)).send({
    name: 'Test Express', number: `T${++n}`, fromStationId: dhaka, toStationId: ctg,
    departTime: '23:30', arriveTime: '05:30', classes: [{ name: 'AC_S', fare: 500, totalSeats: seats }],
  });
  assert.equal(train.status, 201, JSON.stringify(train.body));
  const id = train.body.data._id;
  await api.patch(`${V1}/admin/trains/${id}/status`).set(bearer(admin.token)).send({ status: 'published' });
  const gen = await api.post(`${V1}/trains/${id}/trips`).set(bearer(op.token)).send({ from: tomorrow(), to: tomorrow() });
  assert.equal(gen.body.data.created, 1);
  const search = await api.get(`${V1}/trips/search`).query({ from: dhaka, to: ctg, date: tomorrow(), limit: 20 });
  const trip = search.body.data.find((t: { trainId: { _id: string } }) => t.trainId._id === id);
  return { trainId: id, tripId: trip._id as string };
}

const book = (tripId: string, quantity = 1, extra: object = {}) =>
  api.post(`${V1}/bookings`).set(bearer(passenger.token)).send({
    tripId, className: 'AC_S', quantity,
    passengers: Array.from({ length: quantity }, (_, i) => ({ name: `Rider ${i}`, age: 30 })),
    ...extra,
  });
const seatsLeft = async (tripId: string) => (await api.get(`${V1}/trips/${tripId}`)).body.data.classes[0].seatsLeft as number;

describe('roles', () => {
  test('passenger hitting operator/admin routes -> 403; no token -> 401', async () => {
    assert.equal((await api.get(`${V1}/trains/mine`).set(bearer(passenger.token))).status, 403);
    assert.equal((await api.get(`${V1}/admin/stats`).set(bearer(passenger.token))).status, 403);
    assert.equal((await api.get(`${V1}/operator/stats`).set(bearer(passenger.token))).status, 403);
    assert.equal((await api.get(`${V1}/bookings/mine`)).status, 401);
  });

  test('operator A cannot edit operator B train', async () => {
    const { trainId } = await publishedTrip(10, opB);
    const r = await api.patch(`${V1}/trains/${trainId}`).set(bearer(opA.token)).send({});
    assert.equal(r.status, 403);
  });

  test('admin promotes passenger to operator, who can then create trains', async () => {
    const u = await h.makeUser('passenger');
    const body = { name: 'Promo', number: `P${++n}`, fromStationId: dhaka, toStationId: ctg, departTime: '07:00', arriveTime: '12:00', classes: [{ name: 'S_CHAIR', fare: 300, totalSeats: 50 }] };
    assert.equal((await api.post(`${V1}/trains`).set(bearer(u.token)).send(body)).status, 403);
    assert.equal((await api.patch(`${V1}/admin/users/${u.id}/role`).set(bearer(admin.token)).send({ role: 'operator' })).status, 200);
    assert.equal((await api.post(`${V1}/trains`).set(bearer(u.token)).send(body)).status, 201);
  });
});

describe('validation', () => {
  test('unique index rejects a duplicate station code', async () => {
    const r = await api.post(`${V1}/admin/stations`).set(bearer(admin.token)).send({ name: 'Again', city: 'Dhaka', code: 'dhk' });
    assert.equal(r.status, 409);
  });

  test('from and to must differ; errors use { success, message }', async () => {
    const r = await api.get(`${V1}/trips/search`).query({ from: dhaka, to: dhaka, date: tomorrow() });
    assert.equal(r.status, 400);
    assert.equal(r.body.success, false);
    assert.match(r.body.message, /different/);
  });

  test('NoSQL operator in query is rejected', async () => {
    assert.equal((await api.get(`${V1}/trips/search?from[$ne]=x&to=${ctg}&date=${tomorrow()}`)).status, 400);
  });
});

describe('search', () => {
  test('pending train is not visible in search', async () => {
    const t = await api.post(`${V1}/trains`).set(bearer(opA.token)).send({
      name: 'Hidden', number: `H${++n}`, fromStationId: dhaka, toStationId: ctg, departTime: '10:00', arriveTime: '15:00', classes: [{ name: 'AC_S', fare: 100, totalSeats: 5 }],
    });
    await api.post(`${V1}/trains/${t.body.data._id}/trips`).set(bearer(opA.token)).send({ from: tomorrow(), to: tomorrow() });
    const s = await api.get(`${V1}/trips/search`).query({ from: dhaka, to: ctg, date: tomorrow(), limit: 20 });
    assert.ok(!s.body.data.some((x: { trainId: { _id: string } }) => x.trainId._id === t.body.data._id));
  });
});

describe('booking and payment', () => {
  test('last seat, two passengers at once: exactly one wins', async () => {
    const { tripId } = await publishedTrip(1);
    const [a, b] = await Promise.all([book(tripId), book(tripId)]);
    assert.deepEqual([a.status, b.status].sort(), [201, 409]);
    assert.equal(await seatsLeft(tripId), 0);
  });

  test('fake fare from the browser is ignored', async () => {
    const { tripId } = await publishedTrip(5);
    const r = await book(tripId, 2, { fare: 1, total: 1 });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.total, 1000);
  });

  test('failed and cancelled payments give seats back', async () => {
    const { tripId } = await publishedTrip(5);
    const a = await book(tripId, 2);
    const b = await book(tripId, 1);
    assert.equal(await seatsLeft(tripId), 2);
    await api.post(`${V1}/payments/fail`).type('form').send({ tran_id: a.body.data.tranId });
    await api.post(`${V1}/payments/cancel`).type('form').send({ tran_id: b.body.data.tranId });
    await api.post(`${V1}/payments/cancel`).type('form').send({ tran_id: b.body.data.tranId }); // repeat must not double-release
    assert.equal(await seatsLeft(tripId), 5);
  });

  test('success posted twice: paid once with a PNR', async () => {
    const { tripId } = await publishedTrip(5);
    const r = await book(tripId, 1);
    const tran = r.body.data.tranId;
    gatewayAmount = '500.00';
    for (let i = 0; i < 2; i++) {
      const s = await api.post(`${V1}/payments/success`).type('form').send({ tran_id: tran, val_id: `val-${tran}` });
      assert.equal(s.status, 303);
    }
    const b = await api.get(`${V1}/bookings/by-tran/${tran}`).set(bearer(passenger.token));
    assert.equal(b.body.data.status, 'paid');
    assert.equal(b.body.data.gatewayResponse, undefined);
    assert.equal(b.body.data.tripId.trainId.fromStationId.code, 'DHK');
    assert.match(b.body.data.pnr, /^[A-Z2-9]{6}$/);
    const first = b.body.data.pnr;
    await api.post(`${V1}/payments/success`).type('form').send({ tran_id: tran, val_id: `val-${tran}` });
    assert.equal((await api.get(`${V1}/bookings/by-tran/${tran}`).set(bearer(passenger.token))).body.data.pnr, first);
    // Paid trip cannot be cancelled; another user cannot read the ticket.
    assert.equal((await api.patch(`${V1}/trips/${tripId}/cancel`).set(bearer(opA.token))).status, 409);
    assert.equal((await api.get(`${V1}/bookings/by-tran/${tran}`).set(bearer(opB.token))).status, 403);
  });

  test('gateway amount mismatch fails the booking and releases seats', async () => {
    const { tripId } = await publishedTrip(3);
    const r = await book(tripId, 1);
    gatewayAmount = '1.00';
    await api.post(`${V1}/payments/success`).type('form').send({ tran_id: r.body.data.tranId, val_id: `val-${r.body.data.tranId}` });
    const b = await api.get(`${V1}/bookings/${r.body.data.bookingId}`).set(bearer(passenger.token));
    assert.equal(b.body.data.status, 'failed');
    assert.equal(await seatsLeft(tripId), 3);
  });

  test('trip in the past cannot be booked', async () => {
    const { tripId } = await publishedTrip(3);
    await h.db.collection('trips').updateOne({ _id: new ObjectId(tripId) }, { $set: { departAt: new Date(Date.now() - 60_000) } });
    const r = await book(tripId, 1);
    assert.equal(r.status, 409);
    assert.match(r.body.message, /departed/);
  });

  test('booking with coach and seats saves to database and prevents duplicate seat booking', async () => {
    const { tripId } = await publishedTrip(10);
    const seatMap = await api.get(`${V1}/trips/${tripId}/seats?class=AC_S`);
    assert.equal(seatMap.status, 200);
    assert.ok(seatMap.body.data.coaches.length > 0);
    const coachName = seatMap.body.data.coaches[0].name;

    const r = await api.post(`${V1}/bookings`).set(bearer(passenger.token)).send({
      tripId,
      className: 'AC_S',
      quantity: 2,
      coach: coachName,
      seats: [`${coachName}-1`, `${coachName}-2`],
      passengers: [
        { name: 'Alice', age: 25 },
        { name: 'Bob', age: 28 },
      ],
    });
    assert.equal(r.status, 201);
    const booking = await api.get(`${V1}/bookings/${r.body.data.bookingId}`).set(bearer(passenger.token));
    assert.equal(booking.body.data.coach, coachName);
    assert.deepEqual(booking.body.data.seats, [`${coachName}-1`, `${coachName}-2`]);
    assert.equal(booking.body.data.passengers[0].seat, `${coachName}-1`);
    assert.equal(booking.body.data.passengers[1].seat, `${coachName}-2`);

    const conflict = await api.post(`${V1}/bookings`).set(bearer(passenger.token)).send({
      tripId,
      className: 'AC_S',
      quantity: 1,
      coach: coachName,
      seats: [`${coachName}-1`],
      passengers: [{ name: 'Charlie', age: 30 }],
    });
    assert.equal(conflict.status, 409);
    assert.match(conflict.body.message, /already booked/);
  });

  test('chat FAQ and Gemini assistant responds', async () => {
    const faq = await api.get(`${V1}/chat/faq`);
    assert.equal(faq.status, 200);
    assert.ok(Array.isArray(faq.body.data));
    assert.ok(faq.body.data.length > 0);

    const empty = await api.post(`${V1}/chat`).send({});
    assert.equal(empty.status, 400);

    const chat = await api.post(`${V1}/chat`).send({ message: 'Hello! How do I select a seat on RailBondhu?' });
    assert.equal(chat.status, 200);
    assert.ok(typeof chat.body.data.reply === 'string');
    assert.ok(chat.body.data.reply.length > 10);
    assert.equal(chat.body.data.model, 'gemini-3.1-flash-lite');
  });
});
