import type { ObjectId } from 'mongodb';
import { db } from '../../config/db.js';

export const TRAIN_STATUS = ['pending', 'published', 'rejected'] as const;

export interface TrainClass {
  name: string;
  fare: number;
  totalSeats: number;
}

export interface TrainDoc {
  _id: ObjectId;
  operatorId: string;
  name: string;
  number: string;
  fromStationId: ObjectId;
  toStationId: ObjectId;
  departTime: string; // HH:mm, Asia/Dhaka
  arriveTime: string;
  classes: TrainClass[];
  status: (typeof TRAIN_STATUS)[number];
  createdAt: Date;
  updatedAt: Date;
}

export const Train = db.collection<TrainDoc>('trains');
