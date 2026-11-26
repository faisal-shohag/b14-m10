import { MongoClient, type Document, type IndexDescription, type ObjectId } from 'mongodb';
import { env } from './env.js';

// ignoreUndefined: an absent optional field is omitted, not stored as null (a null pnr would collide in its unique index).
export const client = new MongoClient(env.MONGODB_URI, { ignoreUndefined: true });
export const db = client.db(); // database name comes from MONGODB_URI; the web app must use the same one

const INDEXES: Record<string, IndexDescription[]> = {
  stations: [{ key: { code: 1 }, unique: true }],
  trains: [{ key: { operatorId: 1 } }, { key: { number: 1 }, unique: true }, { key: { fromStationId: 1, toStationId: 1, status: 1 } }],
  trips: [{ key: { trainId: 1, date: 1 }, unique: true }, { key: { date: 1, status: 1 } }],
  bookings: [
    { key: { userId: 1 } },
    { key: { tripId: 1 } },
    { key: { status: 1 } },
    { key: { tranId: 1 }, unique: true },
    { key: { pnr: 1 }, unique: true, sparse: true },
  ],
};

// Shared across warm serverless invocations; reset on failure so the next request retries.
let connecting: Promise<unknown> | undefined;
export const connectDb = () =>
  (connecting ??= client
    .connect()
    .then(() => Promise.all(Object.entries(INDEXES).map(([name, indexes]) => db.collection(name).createIndexes(indexes))))
    .catch((e) => {
      connecting = undefined;
      throw e;
    }));

/**
 * Replaces the id in each of `fields` with the referenced document (null if it no longer exists), in one query.
 * Returns the loaded documents so a nested reference can be populated on them.
 */
export async function populate(docs: Document[], fields: string[], collection: string, projection: Document) {
  const ids = docs.flatMap((d) => fields.map((f) => d[f] as ObjectId));
  const rows = await db.collection(collection).find({ _id: { $in: ids } }, { projection }).toArray();
  const byId = new Map(rows.map((r) => [String(r._id), r]));
  for (const d of docs) for (const f of fields) d[f] = byId.get(String(d[f])) ?? null;
  return rows;
}
