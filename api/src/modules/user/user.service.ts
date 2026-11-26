import { ObjectId } from 'mongodb';
import { db } from '../../config/db.js';
import { AppError } from '../../shared/errors.js';
import { escapeRegex, oneOf, optOneOf, optStr, pageMeta, str } from '../../shared/validate.js';

export const ROLES = ['passenger', 'operator', 'admin'] as const;

// Better Auth owns this collection (web app); the API reads it and edits only profile fields and role.
const users = () => db.collection('user');
const oid = (id: string) => new ObjectId(id);
const PUBLIC = { projection: { name: 1, email: 1, phone: 1, role: 1, createdAt: 1 } };
const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;

export const userService = {
  async me(id: string) {
    const u = await users().findOne({ _id: oid(id) }, PUBLIC);
    if (!u) throw new AppError(404, 'User not found', 'NOT_FOUND');
    return { ...u, role: u.role ?? 'passenger' };
  },

  async updateMe(id: string, b: Record<string, unknown>) {
    const name = str(b.name, 'Name', { min: 2, max: 60 });
    const phone = optStr(b.phone, 'Phone', { max: 20 });
    if (phone && !BD_PHONE.test(phone.replace(/[\s-]/g, ''))) throw new AppError(400, 'Enter a valid Bangladeshi mobile number', 'VALIDATION');
    await users().updateOne({ _id: oid(id) }, { $set: { name, phone: phone?.replace(/[\s-]/g, '') ?? null, updatedAt: new Date() } });
    return userService.me(id);
  },

  async list(q: Record<string, unknown>, p: { page: number; limit: number; skip: number }) {
    const search = optStr(q.q, 'Search', { max: 80 });
    const role = optOneOf(q.role, 'role', ROLES);
    const filter: Record<string, unknown> = {};
    if (search) filter.$or = [{ name: { $regex: escapeRegex(search), $options: 'i' } }, { email: { $regex: escapeRegex(search), $options: 'i' } }];
    if (role) filter.role = role === 'passenger' ? { $in: ['passenger', null] } : role;
    const [items, total] = await Promise.all([
      users().find(filter, PUBLIC).sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).toArray(),
      users().countDocuments(filter),
    ]);
    return { items: items.map((u) => ({ ...u, role: u.role ?? 'passenger' })), meta: pageMeta(p, total) };
  },

  async setRole(actorId: string, id: string, roleInput: unknown) {
    const role = oneOf(roleInput, 'role', ROLES);
    if (id === actorId) throw new AppError(400, 'You cannot change your own role', 'VALIDATION');
    const r = await users().updateOne({ _id: oid(id) }, { $set: { role, updatedAt: new Date() } });
    if (!r.matchedCount) throw new AppError(404, 'User not found', 'NOT_FOUND');
    return userService.me(id);
  },
};
