'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Ticket as TicketIcon } from 'lucide-react';
import type { Booking, BookingStatus } from '@/types';
import { useApi } from '@/hooks/use-api';
import { bdt, classLabel, formatLongDate, formatTime } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/page-skeleton';
import { Paginator } from '@/components/paginator';
import { StatusBadge } from '@/components/status-badge';
import { ButtonLink } from '@/components/button-link';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const FILTERS: { value: '' | BookingStatus; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'paid', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function MyBookingsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, meta, error, loading } = useApi<Booking[]>(`/bookings/mine?page=${page}&limit=10${status ? `&status=${status}` : ''}`);

  return (
    <>
      <PageHeader title="My bookings" description="Your tickets and payment history. Open a confirmed booking to view or print the ticket." actions={<ButtonLink href="/">Book a new trip</ButtonLink>} />
      <Tabs value={status} onValueChange={(v) => { setStatus(v as string); setPage(1); }} className="mb-4">
        <TabsList>{FILTERS.map((f) => <TabsTrigger key={f.value} value={f.value}>{f.label}</TabsTrigger>)}</TabsList>
      </Tabs>

      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : error ? (
        <ErrorNotice message={error} />
      ) : !data?.length ? (
        <EmptyState icon={TicketIcon} title="No bookings yet" description="When you book a train, your tickets will appear here." action={<ButtonLink href="/">Search trains</ButtonLink>} />
      ) : (
        <div className="space-y-3">
          {data.map((b) => {
            const t = b.tripId.trainId;
            return (
              <Link key={b._id} href={`/account/bookings/${b._id}`} className="block">
                <Card className="flex-row items-center gap-4 p-4 transition-shadow hover:shadow-md">
                  <div className="hidden w-16 shrink-0 flex-col items-center rounded-lg bg-primary/10 py-2 text-primary sm:flex">
                    <span className="text-xs font-medium uppercase">{formatLongDate(b.tripId.departAt).split(' ')[2]}</span>
                    <span className="font-heading text-2xl font-bold leading-none">{formatLongDate(b.tripId.departAt).split(' ')[1]}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading font-semibold">
                      {t.fromStationId.city} → {t.toStationId.city}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {t.name} #{t.number} · {formatLongDate(b.tripId.departAt)}, {formatTime(b.tripId.departAt)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {b.quantity} × {classLabel(b.className)}
                      {b.coach && <> · Coach {b.coach}{b.seats && b.seats.length > 0 && ` (${b.seats.join(', ')})`}</>}
                      {b.pnr && <> · PNR <span className="font-mono font-semibold text-foreground">{b.pnr}</span></>}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <StatusBadge status={b.status} />
                    <span className="font-semibold">{bdt(b.total)}</span>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Card>
              </Link>
            );
          })}
          <Paginator meta={meta} onPage={setPage} />
        </div>
      )}
    </>
  );
}
