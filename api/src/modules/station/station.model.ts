import type { Document, ObjectId } from 'mongodb';
import { db, populate } from '../../config/db.js';

export interface StationDoc {
  _id: ObjectId;
  name: string;
  city: string;
  code: string; // stored uppercase
  createdAt: Date;
  updatedAt: Date;
}

export const Station = db.collection<StationDoc>('stations');

export const populateStations = (trains: Document[]) => populate(trains, ['fromStationId', 'toStationId'], 'stations', { name: 1, city: 1, code: 1 });
