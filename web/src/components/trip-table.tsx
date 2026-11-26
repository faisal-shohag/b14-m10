'use client';

import Link from 'next/link';
import { Ban, Users } from 'lucide-react';
import type { Trip } from '@/types';
import { bdt, classLabel, formatLongDate, formatTime } from '@/lib/format';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/** Per-trip seats sold/left per class and revenue. `onCancel` adds a cancel action. */
export function TripTable({ trips, onCancel }: { trips: Trip[]; onCancel?: (t: Trip) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Date</TableHead>
          <TableHead>Train</TableHead>
          <TableHead className="min-w-64">Seats sold / capacity</TableHead>
          <TableHead className="text-right">Paid seats</TableHead>
          <TableHead className="text-right">Revenue</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="pr-4 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {trips.map((trip) => (
          <TableRow key={trip._id}>
            <TableCell className="pl-4"><p className="font-medium">{formatLongDate(trip.departAt)}</p><p className="text-xs text-muted-foreground">{formatTime(trip.departAt)} → {formatTime(trip.arriveAt)}</p></TableCell>
            <TableCell><p className="font-medium">{trip.trainId.name}</p><p className="text-xs text-muted-foreground">{trip.trainId.fromStationId.code} → {trip.trainId.toStationId.code}</p></TableCell>
            <TableCell>
              <div className="space-y-1.5">
                {trip.classes.map((c) => {
                  const taken = c.totalSeats - c.seatsLeft;
                  return (
                    <div key={c.name} className="grid grid-cols-[6.5rem_1fr_4.5rem] items-center gap-2 text-xs">
                      <span className="truncate">{classLabel(c.name)}</span>
                      <Progress value={(taken / c.totalSeats) * 100} className="h-1.5" aria-label={`${classLabel(c.name)} occupancy`} />
                      <span className="text-right tabular-nums text-muted-foreground">{taken}/{c.totalSeats}</span>
                    </div>
                  );
                })}
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">{trip.seatsSold ?? 0}</TableCell>
            <TableCell className="text-right tabular-nums font-medium">{bdt(trip.revenue ?? 0)}</TableCell>
            <TableCell><StatusBadge status={trip.status} /></TableCell>
            <TableCell className="pr-4">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" render={<Link href={`/operator/trips/${trip._id}/passengers`} />} nativeButton={false}><Users /> Passengers</Button>
                {onCancel && trip.status === 'scheduled' && new Date(trip.departAt) > new Date() && (
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onCancel(trip)}><Ban /> Cancel</Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
