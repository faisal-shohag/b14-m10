'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Route } from 'lucide-react';
import { toast } from 'sonner';
import type { Trip } from '@/types';
import { callApi, useApi } from '@/hooks/use-api';
import { formatLongDate } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { Paginator } from '@/components/paginator';
import { TripTable } from '@/components/trip-table';
import { ConfirmDialog } from '@/components/action-dialogs';
import { ButtonLink } from '@/components/button-link';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

function Trips() {
  const trainId = useSearchParams().get('trainId');
  const [when, setWhen] = useState('upcoming');
  const [page, setPage] = useState(1);
  const [cancelling, setCancelling] = useState<Trip | null>(null);
  const { data, meta, error, loading, reload } = useApi<Trip[]>(`/trips/mine?when=${when}&page=${page}&limit=20${trainId ? `&trainId=${trainId}` : ''}`);

  return (
    <>
      <PageHeader
        title="My trips"
        description={trainId && data?.[0] ? `Daily trips of ${data[0].trainId.name}.` : 'Every scheduled run of your trains, with seats sold and revenue.'}
        actions={trainId ? <ButtonLink href="/operator/trips" variant="outline">All trains</ButtonLink> : undefined}
      />
      <Tabs value={when} onValueChange={(v) => { setWhen(v as string); setPage(1); }} className="mb-4">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>
      {loading && !data ? <PageSkeleton rows={0} /> : error ? <ErrorNotice message={error} /> : !data?.length ? (
        <EmptyState icon={Route} title="No trips" description="Generate trips from My trains to open a train for booking on specific dates." action={<ButtonLink href="/operator/trains">Go to my trains</ButtonLink>} />
      ) : (
        <Card className="p-0"><TripTable trips={data} onCancel={setCancelling} /></Card>
      )}
      <Paginator meta={meta} onPage={setPage} />

      <ConfirmDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title="Cancel this trip?"
        description={cancelling ? `${cancelling.trainId.name} on ${formatLongDate(cancelling.departAt)}. Only trips without paid bookings can be cancelled.` : ''}
        confirmLabel="Cancel trip"
        destructive
        onConfirm={async () => {
          try {
            await callApi(`/trips/${cancelling!._id}/cancel`, { method: 'PATCH' });
            toast.success('Trip cancelled');
            await reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not cancel');
          }
        }}
      />
    </>
  );
}

export default function MyTripsPage() {
  return <Suspense fallback={<PageSkeleton rows={0} />}><Trips /></Suspense>;
}
