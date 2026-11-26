'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, Loader2, MoreHorizontal, Pencil, Plus, Route, Trash2, TrainFront } from 'lucide-react';
import { toast } from 'sonner';
import type { Train } from '@/types';
import { callApi, useApi } from '@/hooks/use-api';
import { bdt, classLabel, todayInDhaka } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { Paginator } from '@/components/paginator';
import { StatusBadge } from '@/components/status-badge';
import { ButtonLink } from '@/components/button-link';
import { ConfirmDialog } from '@/components/action-dialogs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

function GenerateTripsDialog({ train, onClose, onDone }: { train: Train | null; onClose: () => void; onDone: () => void }) {
  const today = todayInDhaka();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!train) return;
    if (to < from) return void toast.error('End date must be on or after start date');
    setBusy(true);
    try {
      const res = await callApi<{ created: number; skipped: number }>(`/trains/${train._id}/trips`, { method: 'POST', body: { from, to } });
      toast.success(`${res.data.created} trip(s) created${res.data.skipped ? `, ${res.data.skipped} day(s) already had a trip` : ''}`);
      onDone();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not generate trips');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={!!train} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Generate trips</DialogTitle>
            <DialogDescription>
              One trip per day for <b>{train?.name}</b> at {train?.departTime}. Seats start at each class&apos;s full capacity. Up to 60 days at a time.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="gen-from">From</Label><Input id="gen-from" type="date" min={today} value={from} onChange={(e) => setFrom(e.target.value)} required /></div>
            <div className="space-y-1.5"><Label htmlFor="gen-to">To</Label><Input id="gen-to" type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} required /></div>
          </div>
          {train?.status !== 'published' && <p className="text-sm text-amber-600 dark:text-amber-400">Trips stay hidden from passengers until an admin publishes this train.</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Generate</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function MyTrainsPage() {
  const [page, setPage] = useState(1);
  const { data, meta, error, loading, reload } = useApi<Train[]>(`/trains/mine?page=${page}&limit=20`);
  const [genFor, setGenFor] = useState<Train | null>(null);
  const [deleting, setDeleting] = useState<Train | null>(null);

  return (
    <>
      <PageHeader title="My trains" description="Trains you operate, their approval status and sales." actions={<ButtonLink href="/operator/trains/new"><Plus /> Add train</ButtonLink>} />
      {loading && !data ? <PageSkeleton rows={0} /> : error ? <ErrorNotice message={error} /> : !data?.length ? (
        <EmptyState icon={TrainFront} title="No trains yet" description="Add your first train. An admin approves it before passengers can book." action={<ButtonLink href="/operator/trains/new">Add a train</ButtonLink>} />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Train</TableHead>
                <TableHead>Route & time</TableHead>
                <TableHead>Classes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Upcoming trips</TableHead>
                <TableHead className="text-right">Sold</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="w-10 pr-4"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((t) => (
                <TableRow key={t._id}>
                  <TableCell className="pl-4"><p className="font-medium">{t.name}</p><p className="text-xs text-muted-foreground">#{t.number}</p></TableCell>
                  <TableCell><p>{t.fromStationId.code} → {t.toStationId.code}</p><p className="text-xs text-muted-foreground">{t.departTime} – {t.arriveTime}</p></TableCell>
                  <TableCell className="max-w-56 whitespace-normal text-xs text-muted-foreground">{t.classes.map((c) => `${classLabel(c.name)} ${bdt(c.fare)}`).join(' · ')}</TableCell>
                  <TableCell><StatusBadge status={t.status} /></TableCell>
                  <TableCell className="text-right tabular-nums">{t.upcomingTrips ?? 0}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.seatsSold ?? 0}</TableCell>
                  <TableCell className="text-right tabular-nums">{bdt(t.revenue ?? 0)}</TableCell>
                  <TableCell className="pr-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${t.name}`} />}><MoreHorizontal /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setGenFor(t)} disabled={t.status === 'rejected'}><CalendarPlus /> Generate trips</DropdownMenuItem>
                        <DropdownMenuItem render={<Link href={`/operator/trips?trainId=${t._id}`} />}><Route /> View trips</DropdownMenuItem>
                        <DropdownMenuItem render={<Link href={`/operator/trains/${t._id}/edit`} />}><Pencil /> Edit</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => setDeleting(t)}><Trash2 /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      <Paginator meta={meta} onPage={setPage} />

      <GenerateTripsDialog train={genFor} onClose={() => setGenFor(null)} onDone={reload} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="The train and all its trips are removed. Trains that already have bookings cannot be deleted."
        confirmLabel="Delete train"
        destructive
        onConfirm={async () => {
          try {
            await callApi(`/trains/${deleting!._id}`, { method: 'DELETE' });
            toast.success('Train deleted');
            await reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not delete');
          }
        }}
      />
    </>
  );
}
