import type { ObjectId } from 'mongodb';
import { db } from '../../config/db.js';
import type { TrainClass } from '../train/train.model.js';

export interface TripDoc {
  _id: ObjectId;
  trainId: ObjectId;
  date: string; // YYYY-MM-DD service day
  departAt: Date;
  arriveAt: Date;
  classes: (TrainClass & { seatsLeft: number })[];
  bookedSeats: string[];
  status: 'scheduled' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

export const Trip = db.collection<TripDoc>('trips');
