// Mirrors the API response shapes (kept by hand: web and api are separate projects).
export type Role = 'passenger' | 'operator' | 'admin';
export type TrainStatus = 'pending' | 'published' | 'rejected';
export type BookingStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export interface Station { _id: string; name: string; city: string; code: string }

export interface TrainClass { name: string; fare: number; totalSeats: number }
export interface TripClass extends TrainClass { seatsLeft: number }

export interface Train {
  _id: string;
  operatorId: string;
  name: string;
  number: string;
  fromStationId: Station;
  toStationId: Station;
  departTime: string;
  arriveTime: string;
  classes: TrainClass[];
  status: TrainStatus;
  createdAt: string;
  // list extras
  operator?: { name: string; email: string } | null;
  seatsSold?: number;
  revenue?: number;
  upcomingTrips?: number;
}

export interface CoachSeat {
  id: string; // e.g. "CHA-1"
  number: number;
  coach: string;
  className: string;
  booked: boolean;
}

export interface CoachLayout {
  name: string;
  className: string;
  seats: CoachSeat[];
}

export interface TripSeatsResponse {
  tripId: string;
  className?: string;
  bookedSeats: string[];
  coaches: CoachLayout[];
}

export interface Trip {
  _id: string;
  trainId: Pick<Train, '_id' | 'name' | 'number' | 'fromStationId' | 'toStationId' | 'departTime' | 'arriveTime' | 'status'>;
  date: string;
  departAt: string;
  arriveAt: string;
  classes: TripClass[];
  bookedSeats?: string[];
  status: 'scheduled' | 'cancelled';
  bookable?: boolean;
  seatsSold?: number;
  revenue?: number;
}

export interface Passenger {
  name: string;
  age: number;
  coach?: string;
  seat?: string;
}

export interface Booking {
  _id: string;
  userId: string;
  tripId: Pick<Trip, '_id' | 'trainId' | 'date' | 'departAt' | 'arriveAt' | 'status'>;
  className: string;
  coach?: string;
  seats?: string[];
  quantity: number;
  passengers: Passenger[];
  total: number;
  status: BookingStatus;
  tranId: string;
  pnr?: string;
  paidAt?: string;
  createdAt: string;
  user?: { name: string; email: string } | null;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface Profile {
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  isError?: boolean;
}

export interface ChatResponse {
  reply: string;
  interactionId: string;
  model: string;
}
