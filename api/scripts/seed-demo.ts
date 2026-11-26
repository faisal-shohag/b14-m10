// Run: pnpm seed:demo  (after `pnpm seed:admin` in web/, which creates the demo operator account)
// Idempotent: upserts stations and trains by code/number, then fills trips for the next 14 days.
import { client, connectDb, db } from '../src/config/db.js';
import { Station } from '../src/modules/station/station.model.js';
import { Train } from '../src/modules/train/train.model.js';
import { tripService } from '../src/modules/trip/trip.service.js';
import { serviceToday, addDays } from '../src/shared/time.js';

const OPERATOR_EMAIL = (process.env.DEMO_OPERATOR_EMAIL ?? 'operator@railbondhu.test').toLowerCase();

const STATIONS = [
  { code: 'DHK', name: 'Kamalapur Railway Station', city: 'Dhaka' },
  { code: 'APT', name: 'Dhaka Airport Railway Station', city: 'Dhaka' },
  { code: 'CTG', name: 'Chattogram Railway Station', city: 'Chattogram' },
  { code: 'SYL', name: 'Sylhet Railway Station', city: 'Sylhet' },
  { code: 'RAJ', name: 'Rajshahi Railway Station', city: 'Rajshahi' },
  { code: 'KHL', name: 'Khulna Railway Station', city: 'Khulna' },
  { code: 'CXB', name: "Cox's Bazar Iconic Railway Station", city: "Cox's Bazar" },
  { code: 'RNG', name: 'Rangpur Railway Station', city: 'Rangpur' },
  { code: 'MYM', name: 'Mymensingh Junction', city: 'Mymensingh' },
  { code: 'CML', name: 'Cumilla Railway Station', city: 'Cumilla' },
  { code: 'DNJ', name: 'Dinajpur Railway Station', city: 'Dinajpur' },
];

const cls = (sChair: number, snigdha: number, acS: number, acB?: number) => [
  { name: 'S_CHAIR', fare: sChair, totalSeats: 300 },
  { name: 'SNIGDHA', fare: snigdha, totalSeats: 120 },
  { name: 'AC_S', fare: acS, totalSeats: 80 },
  ...(acB ? [{ name: 'AC_B', fare: acB, totalSeats: 24 }] : []),
];

const TRAINS = [
  { number: '701', name: 'Subarna Express', from: 'DHK', to: 'CTG', departTime: '16:30', arriveTime: '21:40', classes: cls(405, 777, 932) },
  { number: '787', name: 'Sonar Bangla Express', from: 'DHK', to: 'CTG', departTime: '07:00', arriveTime: '12:10', classes: cls(450, 834, 1002) },
  { number: '722', name: 'Mohanagar Express', from: 'CTG', to: 'DHK', departTime: '12:30', arriveTime: '19:10', classes: cls(345, 656, 788) },
  { number: '709', name: 'Parabat Express', from: 'DHK', to: 'SYL', departTime: '06:20', arriveTime: '13:00', classes: cls(375, 719, 863) },
  { number: '773', name: 'Kalni Express', from: 'SYL', to: 'DHK', departTime: '06:15', arriveTime: '13:05', classes: cls(375, 719, 863) },
  { number: '753', name: 'Silk City Express', from: 'DHK', to: 'RAJ', departTime: '14:45', arriveTime: '21:00', classes: cls(400, 765, 916, 1380) },
  { number: '725', name: 'Sundarban Express', from: 'DHK', to: 'KHL', departTime: '08:15', arriveTime: '14:50', classes: cls(505, 966, 1156, 1736) },
  { number: '814', name: "Cox's Bazar Express", from: 'DHK', to: 'CXB', departTime: '22:30', arriveTime: '07:20', classes: cls(695, 1325, 1590, 2393) },
  { number: '771', name: 'Rangpur Express', from: 'DHK', to: 'RNG', departTime: '09:10', arriveTime: '18:40', classes: cls(560, 1070, 1282) },
];

await connectDb();

const operator = await db.collection('user').findOne({ email: OPERATOR_EMAIL });
if (!operator) {
  console.error(`Demo operator ${OPERATOR_EMAIL} not found. Run "pnpm seed:admin" in web/ first.`);
  process.exit(1);
}
const operatorId = String(operator._id);

const now = new Date();
for (const s of STATIONS) await Station.updateOne({ code: s.code }, { $set: { ...s, updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true });
const byCode = new Map((await Station.find().toArray()).map((s) => [s.code, s._id]));

const actor = { id: operatorId, email: OPERATOR_EMAIL, name: 'Demo operator', role: 'admin' as const };
const from = serviceToday();
let trips = 0;
for (const t of TRAINS) {
  const train = await Train.findOneAndUpdate(
    { number: t.number },
    { $set: { name: t.name, number: t.number, departTime: t.departTime, arriveTime: t.arriveTime, classes: t.classes, fromStationId: byCode.get(t.from)!, toStationId: byCode.get(t.to)!, operatorId, status: 'published', updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true, returnDocument: 'after' },
  );
  trips += (await tripService.generate(actor, String(train!._id), { from, to: addDays(from, 13) })).created;
}

console.log(`Seeded ${STATIONS.length} stations, ${TRAINS.length} trains, ${trips} new trips (operator ${OPERATOR_EMAIL}).`);
await client.close();
