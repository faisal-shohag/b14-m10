'use client';

import { useState } from 'react';
import { Check, EyeOff, ListChecks, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Train, TrainStatus } from '@/types';
import { callApi, useApi } from '@/hooks/use-api';
import { bdt, classLabel, formatDate } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { Paginator } from '@/components/paginator';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function TrainModerationPage() {
  const [status, setStatus] = useState<TrainStatus | ''>('pending');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const qs = new URLSearchParams({ page: String(page), limit: '20', ...(status && { status }), ...(q.trim() && { q: q.trim() }) });
  const { data, meta, error, loading, reload } = useApi<Train[]>(`/admin/trains?${qs}`);

  async function setTrainStatus(t: Train, next: TrainStatus, label: string) {
    setBusy(t._id);
    try {
      await callApi(`/admin/trains/${t._id}/status`, { method: 'PATCH', body: { status: next } });
      toast.success(`${t.name} ${label}`);
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not update');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Train approvals" description="Publish trains so passengers can find them, reject bad submissions, or unpublish a live train." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={status} onValueChange={(v) => { setStatus(v as TrainStatus | ''); setPage(1); }}>
          <TabsList>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="published">Published</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="">All</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Train name or number" className="pl-9" aria-label="Search trains" />
        </div>
      </div>

      {loading && !data ? <PageSkeleton rows={0} /> : error ? <ErrorNotice message={error} /> : !data?.length ? (
        <EmptyState icon={ListChecks} title={status === 'pending' ? 'Nothing to review' : 'No trains'} description={status === 'pending' ? 'All submitted trains have been reviewed.' : 'No trains match this filter.'} />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Train</TableHead><TableHead>Operator</TableHead><TableHead>Route & time</TableHead><TableHead>Classes</TableHead><TableHead>Status</TableHead><TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((t) => (
                <TableRow key={t._id}>
                  <TableCell className="pl-4"><p className="font-medium">{t.name}</p><p className="text-xs text-muted-foreground">#{t.number} · added {formatDate(t.createdAt)}</p></TableCell>
                  <TableCell><p>{t.operator?.name ?? '—'}</p><p className="text-xs text-muted-foreground">{t.operator?.email}</p></TableCell>
                  <TableCell><p>{t.fromStationId.city} → {t.toStationId.city}</p><p className="text-xs text-muted-foreground">{t.departTime} – {t.arriveTime}</p></TableCell>
                  <TableCell className="max-w-56 whitespace-normal text-xs text-muted-foreground">{t.classes.map((c) => `${classLabel(c.name)} ${bdt(c.fare)} × ${c.totalSeats}`).join(' · ')}</TableCell>
                  <TableCell><StatusBadge status={t.status} /></TableCell>
                  <TableCell className="pr-4">
                    <div className="flex justify-end gap-1">
                      {t.status !== 'published' && <Button size="sm" disabled={busy === t._id} onClick={() => setTrainStatus(t, 'published', 'published')}><Check /> Approve</Button>}
                      {t.status === 'pending' && <Button size="sm" variant="outline" className="text-destructive" disabled={busy === t._id} onClick={() => setTrainStatus(t, 'rejected', 'rejected')}><X /> Reject</Button>}
                      {t.status === 'published' && <Button size="sm" variant="outline" disabled={busy === t._id} onClick={() => setTrainStatus(t, 'pending', 'unpublished')}><EyeOff /> Unpublish</Button>}
                    </div>
                  </TableCell>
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
