'use client';

import { Armchair, CalendarClock, Plus, TrainFront, Wallet } from 'lucide-react';
import type { Trip } from '@/types';
import { useApi } from '@/hooks/use-api';
import { bdt } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { StatCard } from '@/components/stat-card';
import { SectionCard } from '@/components/section-card';
import { TripTable } from '@/components/trip-table';
import { EmptyState } from '@/components/empty-state';
import { ButtonLink } from '@/components/button-link';

interface Stats { paidBookings: number; seatsSold: number; revenue: number; trains: Record<string, number>; upcomingTrips: number }

export default function OperatorDashboard() {
  const { data: s, error, loading } = useApi<Stats>('/operator/stats');
  const { data: trips } = useApi<Trip[]>('/trips/mine?when=upcoming&limit=8');
  if (loading) return <PageSkeleton />;
  if (error || !s) return <ErrorNotice message={error || 'Could not load dashboard'} />;
  const trainCount = Object.values(s.trains).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader title="Operator dashboard" description="Totals across all of your trains." actions={<ButtonLink href="/operator/trains/new"><Plus /> Add train</ButtonLink>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label="Revenue" value={bdt(s.revenue)} hint={`${s.paidBookings} paid bookings`} />
        <StatCard icon={Armchair} label="Seats sold" value={s.seatsSold} />
        <StatCard icon={TrainFront} label="Trains" value={trainCount} hint={`${s.trains.published ?? 0} published · ${s.trains.pending ?? 0} pending`} />
        <StatCard icon={CalendarClock} label="Upcoming trips" value={s.upcomingTrips} />
      </div>
      <SectionCard title="Next departures" description="Seats sold and left per class, and revenue per trip." action={<ButtonLink href="/operator/trips" variant="outline" size="sm">All trips</ButtonLink>}>
        {!trips ? <PageSkeleton rows={0} /> : trips.length === 0 ? (
          <EmptyState icon={CalendarClock} title="No upcoming trips" description="Generate trips for a published train to start selling seats." action={<ButtonLink href="/operator/trains">My trains</ButtonLink>} />
        ) : (
          <div className="-mx-4"><TripTable trips={trips} /></div>
        )}
      </SectionCard>
    </>
  );
}
