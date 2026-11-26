import { ObjectId } from 'mongodb';
import { db } from '../config/db.js';
import { isId } from './validate.js';

export interface UserInfo { name: string; email: string }

/** Read-only lookup in Better Auth's `user` collection (owned by the web app). */
export async function findUsersByIds(ids: string[]): Promise<Map<string, UserInfo>> {
  const valid = [...new Set(ids)].filter(isId);
  if (valid.length === 0) return new Map();
  const rows = await db
    .collection('user')
    .find({ _id: { $in: valid.map((i) => new ObjectId(i)) } }, { projection: { name: 1, email: 1 } })
    .toArray();
  return new Map(rows.map((r) => [String(r._id), { name: r.name as string, email: r.email as string }]));
}

export async function userCountsByRole(): Promise<Record<string, number>> {
  const rows = await db
    .collection('user')
    .aggregate<{ _id: string | null; n: number }>([{ $group: { _id: '$role', n: { $sum: 1 } } }])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id ?? 'passenger', r.n]));
}
