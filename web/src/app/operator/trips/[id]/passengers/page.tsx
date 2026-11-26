'use client';

import { use, useState } from 'react';
import { Printer, Users } from 'lucide-react';
import type { Booking, Train, Trip } from '@/types';
import { useApi } from '@/hooks/use-api';
import { classLabel, formatLongDate, formatTime } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { Paginator } from '@/components/paginator';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Data { trip: Omit<Trip, 'trainId'> & { trainId: Train }; bookings: Pick<Booking, '_id' | 'className' | 'quantity' | 'passengers' | 'pnr'>[] }

export default function TripPassengersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [page, setPage] = useState(1);
  const { data, meta, error, loading } = useApi<Data>(`/operator/trips/${id}/passengers?page=${page}&limit=100`);
  if (loading && !data) return <PageSkeleton rows={0} />;
  if (error || !data) return <ErrorNotice message={error || 'Trip not found'} />;

  const { trip, bookings } = data;
  const rows = bookings.flatMap((b) => b.passengers.map((p, i) => ({ key: `${b._id}-${i}`, ...p, className: b.className, pnr: b.pnr })));

  return (
    <>
      <PageHeader
        title={`Passengers · ${trip.trainId.name}`}
        description={`${trip.trainId.fromStationId.city} → ${trip.trainId.toStationId.city} · ${formatLongDate(trip.departAt)}, ${formatTime(trip.departAt)} · ${rows.length} passenger(s) on this page`}
        actions={<Button variant="outline" className="print:hidden" onClick={() => window.print()}><Printer /> Print list</Button>}
      />
      {rows.length === 0 ? (
        <EmptyState icon={Users} title="No paid passengers yet" description="Passengers appear here once their payment is confirmed." />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead className="pl-4">#</TableHead><TableHead>Name</TableHead><TableHead>Age</TableHead><TableHead>Class</TableHead><TableHead className="pr-4">PNR</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={r.key}>
                  <TableCell className="pl-4 text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="tabular-nums">{r.age}</TableCell>
                  <TableCell>{classLabel(r.className)}</TableCell>
                  <TableCell className="pr-4 font-mono font-semibold">{r.pnr}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      <Paginator meta={meta} onPage={setPage} />
    </>
  );
}
