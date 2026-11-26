'use client';

import { useRouter } from 'next/navigation';
import { ArrowDownUp, CalendarX2, Clock, TrainFront } from 'lucide-react';
import type { Station, Trip } from '@/types';
import { useApi } from '@/hooks/use-api';
import { bdt, classLabel, formatLongDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { SearchForm } from '@/components/search-form';
import { Journey } from '@/components/journey';
import { Paginator } from '@/components/paginator';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/page-skeleton';
import { ButtonLink } from '@/components/button-link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Query = Record<string, string | undefined>;

function TripCard({ trip, cls }: { trip: Trip; cls?: string }) {
  const t = trip.trainId;
  const classes = cls ? trip.classes.filter((c) => c.name === cls) : trip.classes;
  const cheapest = Math.min(...classes.map((c) => c.fare));
  const soldOut = classes.every((c) => c.seatsLeft === 0);
  return (
    <Card className="gap-0 overflow-hidden p-0 transition-shadow hover:shadow-md">
      <div className="grid gap-5 p-5 md:grid-cols-[14rem_1fr_auto] md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><TrainFront className="size-5" /></span>
            <div>
              <h3 className="font-heading font-bold leading-tight">{t.name}</h3>
              <p className="text-xs text-muted-foreground">Train #{t.number}</p>
            </div>
          </div>
        </div>
        <Journey from={t.fromStationId} to={t.toStationId} departAt={trip.departAt} arriveAt={trip.arriveAt} />
        <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
          <p className="text-right">
            <span className="block text-xs text-muted-foreground">from</span>
            <span className="font-heading text-2xl font-bold text-primary">{bdt(cheapest)}</span>
          </p>
          <ButtonLink href={`/trips/${trip._id}${cls ? `?class=${cls}` : ''}`} disabled={soldOut} variant={soldOut ? 'outline' : 'default'} size="lg">
            {soldOut ? 'Sold out' : 'Select seats'}
          </ButtonLink>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t bg-muted/40 px-5 py-3">
        {classes.map((c) => (
          <div key={c.name} className={cn('flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-sm', c.seatsLeft === 0 && 'opacity-60')}>
            <span className="font-medium">{classLabel(c.name)}</span>
            <span className="text-muted-foreground">{bdt(c.fare)}</span>
            {c.seatsLeft === 0 ? (
              <Badge variant="outline" className="border-transparent bg-red-500/10 text-red-700 dark:text-red-400">Sold out</Badge>
            ) : (
              <Badge variant="outline" className={cn('border-transparent', c.seatsLeft <= 10 ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400' : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400')}>
                {c.seatsLeft} left
              </Badge>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function SearchResults({ stations, query }: { stations: Station[]; query: Query }) {
  const router = useRouter();
  const { from, to, date } = query;
  const cls = query.class;
  const sort = query.sort === 'fare' ? 'fare' : 'departure';
  const page = query.page ?? '1';
  const ready = !!(from && to && date);

  const params = new URLSearchParams({ from: from ?? '', to: to ?? '', date: date ?? '', sort, page, limit: '10' });
  if (cls) params.set('class', cls);
  const { data, meta, error, loading } = useApi<Trip[]>(ready ? `/trips/search?${params}` : null);

  const go = (patch: Query) => {
    const next = new URLSearchParams(Object.entries({ ...query, ...patch }).filter(([, v]) => v) as [string, string][]);
    router.push(`/search?${next}`);
  };

  const fromSt = stations.find((s) => s._id === from);
  const toSt = stations.find((s) => s._id === to);

  return (
    <div className="flex-1 bg-muted/30">
      <div className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <SearchForm key={`${from}${to}${date}${cls}`} stations={stations} initial={query} variant="compact" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!ready ? (
          <EmptyState icon={TrainFront} title="Start a search" description="Choose your stations and travel date above to see available trains." />
        ) : (
          <>
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h1 className="font-heading text-2xl font-bold">
                  {fromSt?.city ?? 'From'} <span className="text-muted-foreground">→</span> {toSt?.city ?? 'To'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {formatLongDate(`${date}T12:00:00+06:00`)}{cls && ` · ${classLabel(cls)}`}{meta && ` · ${meta.total} train${meta.total === 1 ? '' : 's'}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ArrowDownUp className="size-4 text-muted-foreground" />
                <Tabs value={sort} onValueChange={(v) => go({ sort: v as string, page: undefined })}>
                  <TabsList>
                    <TabsTrigger value="departure"><Clock /> Departure</TabsTrigger>
                    <TabsTrigger value="fare">Lowest fare</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>

            {loading ? (
              <div className="space-y-4" aria-busy="true">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
              </div>
            ) : error ? (
              <ErrorNotice message={error} />
            ) : !data?.length ? (
              <EmptyState
                icon={CalendarX2}
                title="No trains on this date"
                description="There are no upcoming departures for this route and date. Try another day or a nearby station."
              />
            ) : (
              <div className="space-y-4">
                {data.map((t) => <TripCard key={t._id} trip={t} cls={cls} />)}
                <Paginator meta={meta} onPage={(p) => go({ page: String(p) })} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
