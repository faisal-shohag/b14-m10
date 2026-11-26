'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Ban, Search, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import type { Booking } from '@/types';
import { callApi, useApi } from '@/hooks/use-api';
import { bdt, classLabel, formatDate, formatDateTime } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { Paginator } from '@/components/paginator';
import { StatusBadge } from '@/components/status-badge';
import { ConfirmDialog } from '@/components/action-dialogs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

function Bookings() {
  const [status, setStatus] = useState(useSearchParams().get('status') ?? '');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const qs = new URLSearchParams({ page: String(page), limit: '20', ...(status && { status }), ...(q.trim() && { q: q.trim() }) });
  const { data, meta, error, loading, reload } = useApi<Booking[]>(`/admin/bookings?${qs}`);

  return (
    <>
      <PageHeader title="Bookings" description="Every booking on the platform. Cancel abandoned pending bookings to release their held seats." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={status} onValueChange={(v) => { setStatus(v as string); setPage(1); }}>
          <TabsList>
            <TabsTrigger value="">All</TabsTrigger>
            <TabsTrigger value="paid">Paid</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="PNR or transaction id" className="pl-9" aria-label="Search bookings" />
        </div>
      </div>

      {loading && !data ? <PageSkeleton rows={0} /> : error ? <ErrorNotice message={error} /> : !data?.length ? (
        <EmptyState icon={Ticket} title="No bookings" description="No bookings match this filter." />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead className="pl-4">Passenger account</TableHead><TableHead>Trip</TableHead><TableHead>Seats</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Status</TableHead><TableHead>PNR</TableHead><TableHead>Created</TableHead><TableHead className="pr-4"><span className="sr-only">Actions</span></TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {data.map((b) => (
                <TableRow key={b._id}>
                  <TableCell className="pl-4"><p className="font-medium">{b.user?.name ?? '—'}</p><p className="text-xs text-muted-foreground">{b.user?.email}</p></TableCell>
                  <TableCell>
                    <p>{b.tripId.trainId.name} <span className="text-muted-foreground">#{b.tripId.trainId.number}</span></p>
                    <p className="text-xs text-muted-foreground">{b.tripId.trainId.fromStationId.code} → {b.tripId.trainId.toStationId.code} · {formatDate(b.tripId.departAt)}</p>
                  </TableCell>
                  <TableCell>
                    <p>{b.quantity} × {classLabel(b.className)}</p>
                    {b.coach && (
                      <p className="text-xs text-muted-foreground font-mono">
                        Coach {b.coach}{b.seats && b.seats.length > 0 && `: ${b.seats.join(', ')}`}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{bdt(b.total)}</TableCell>
                  <TableCell><StatusBadge status={b.status} /></TableCell>
                  <TableCell>{b.pnr ? <Link href={`/account/bookings/${b._id}`} className="font-mono font-semibold text-primary hover:underline">{b.pnr}</Link> : '—'}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDateTime(b.createdAt)}</TableCell>
                  <TableCell className="pr-4">
                    {b.status === 'pending' && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setCancelling(b)}><Ban /> Cancel</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      <Paginator meta={meta} onPage={setPage} />

      <ConfirmDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title="Cancel pending booking?"
        description="Use this for abandoned payments. The booking is marked cancelled and its seats return to sale. If the passenger is still paying, their payment will not be accepted."
        confirmLabel="Cancel booking"
        destructive
        onConfirm={async () => {
          try {
            await callApi(`/admin/bookings/${cancelling!._id}/cancel`, { method: 'PATCH' });
            toast.success('Booking cancelled, seats released');
            await reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not cancel');
          }
        }}
      />
    </>
  );
}

export default function AdminBookingsPage() {
  return <Suspense fallback={<PageSkeleton rows={0} />}><Bookings /></Suspense>;
}
