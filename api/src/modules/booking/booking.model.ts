import type { ObjectId } from 'mongodb';
import { db } from '../../config/db.js';

export const BOOKING_STATUS = ['pending', 'paid', 'failed', 'cancelled'] as const;

export interface BookingDoc {
  _id: ObjectId;
  userId: string;
  tripId: ObjectId;
  className: string;
  coach?: string;
  seats: string[];
  quantity: number;
  passengers: { name: string; age: number; coach?: string; seat?: string }[];
  total: number;
  status: (typeof BOOKING_STATUS)[number];
  tranId: string;
  valId?: string;
  pnr?: string;
  paidAt?: Date;
  gatewayResponse?: unknown; // never sent to clients: read with HIDE_GATEWAY
  createdAt: Date;
  updatedAt: Date;
}

export const Booking = db.collection<BookingDoc>('bookings');

export const HIDE_GATEWAY = { projection: { gatewayResponse: 0 } } as const;
