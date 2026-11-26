import { notFound } from 'next/navigation';
import { api } from '@/lib/api';
import type { Trip } from '@/types';
import { TripDetail } from './trip-detail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const trip = await api<Trip>(`/trips/${(await params).id}`).then((r) => r.data).catch(() => null);
  return { title: trip ? `${trip.trainId.name} · ${trip.trainId.fromStationId.city} to ${trip.trainId.toStationId.city}` : 'Trip' };
}

export default async function TripPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ class?: string }> }) {
  const trip = await api<Trip>(`/trips/${(await params).id}`).then((r) => r.data).catch(() => null);
  if (!trip) notFound();
  return <TripDetail trip={trip} initialClass={(await searchParams).class} />;
}
