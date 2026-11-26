'use client';

import { Clock, ListChecks, Ticket, TrainFront, Users, Wallet } from 'lucide-react';
import { useApi } from '@/hooks/use-api';
import { bdt } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { StatCard } from '@/components/stat-card';
import { SectionCard } from '@/components/section-card';
import { ButtonLink } from '@/components/button-link';

interface Stats {
  users: Record<string, number> & { total: number };
  trains: Record<string, number> & { total: number };
  paidBookings: number;
  seatsSold: number;
  revenue: number;
  pendingBookings: number;
}

export default function AdminOverview() {
  const { data: s, error, loading } = useApi<Stats>('/admin/stats');
  if (loading) return <PageSkeleton />;
  if (error || !s) return <ErrorNotice message={error || 'Could not load stats'} />;

  return (
    <>
      <PageHeader title="Overview" description="Platform totals across all operators." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label="Total revenue" value={bdt(s.revenue)} hint={`${s.seatsSold} seats sold`} />
        <StatCard icon={Ticket} label="Paid bookings" value={s.paidBookings} hint={`${s.pendingBookings} awaiting payment`} />
        <StatCard icon={Users} label="Users" value={s.users.total} hint={`${s.users.passenger ?? 0} passengers · ${s.users.operator ?? 0} operators`} />
        <StatCard icon={TrainFront} label="Trains" value={s.trains.total} hint={`${s.trains.published ?? 0} published`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Train approvals" description="New and edited trains wait here until you publish them." action={<ButtonLink href="/admin/trains" size="sm" variant="outline">Review</ButtonLink>}>
          <p className="flex items-center gap-3 text-3xl font-bold"><ListChecks className="size-7 text-primary" /> {s.trains.pending ?? 0} <span className="text-base font-normal text-muted-foreground">pending</span></p>
        </SectionCard>
        <SectionCard title="Stale holds" description="Pending bookings hold seats until paid. Cancel abandoned ones to release seats." action={<ButtonLink href="/admin/bookings?status=pending" size="sm" variant="outline">Open</ButtonLink>}>
          <p className="flex items-center gap-3 text-3xl font-bold"><Clock className="size-7 text-amber-500" /> {s.pendingBookings} <span className="text-base font-normal text-muted-foreground">pending</span></p>
        </SectionCard>
      </div>
    </>
  );
}
