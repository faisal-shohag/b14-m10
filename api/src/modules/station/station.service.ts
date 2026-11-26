import { ObjectId } from 'mongodb';
import { AppError } from '../../shared/errors.js';
import { escapeRegex, str } from '../../shared/validate.js';
import { Train } from '../train/train.model.js';
import { Station } from './station.model.js';

const parse = (b: Record<string, unknown>) => ({
  name: str(b.name, 'Name', { max: 80 }),
  city: str(b.city, 'City', { max: 80 }),
  code: str(b.code, 'Code', { min: 2, max: 6 }).toUpperCase(),
});

export const stationService = {
  list: (q?: string) =>
    Station.find(q ? { $or: ['name', 'city', 'code'].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: 'i' } })) } : {})
      .sort({ name: 1 })
      .toArray(),

  async create(b: Record<string, unknown>) {
    const now = new Date();
    const station = { _id: new ObjectId(), ...parse(b), createdAt: now, updatedAt: now };
    await Station.insertOne(station);
    return station;
  },

  async update(id: string, b: Record<string, unknown>) {
    const s = await Station.findOneAndUpdate({ _id: new ObjectId(id) }, { $set: { ...parse(b), updatedAt: new Date() } }, { returnDocument: 'after' });
    if (!s) throw new AppError(404, 'Station not found', 'NOT_FOUND');
    return s;
  },

  async remove(id: string) {
    const _id = new ObjectId(id);
    if (await Train.findOne({ $or: [{ fromStationId: _id }, { toStationId: _id }] }, { projection: { _id: 1 } })) {
      throw new AppError(409, 'Station is used by a train and cannot be deleted', 'IN_USE');
    }
    const s = await Station.findOneAndDelete({ _id });
    if (!s) throw new AppError(404, 'Station not found', 'NOT_FOUND');
  },
};
