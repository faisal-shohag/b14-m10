'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Armchair, ArrowLeft, Check, Minus, Plus, TrainFront } from 'lucide-react';
import type { Trip } from '@/types';
import { bdt, classLabel, formatLongDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Journey } from '@/components/journey';
import { SeatPicker } from '@/components/seat-picker';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

const MAX_SEATS = 4;

export function TripDetail({ trip, initialClass }: { trip: Trip; initialClass?: string }) {
  const router = useRouter();
  const t = trip.trainId;
  const firstOpen = trip.classes.find((c) => c.seatsLeft > 0)?.name;
  const [cls, setCls] = useState(trip.classes.some((c) => c.name === initialClass && c.seatsLeft > 0) ? initialClass! : firstOpen);
  const [qty, setQty] = useState(1);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [selectedCoach, setSelectedCoach] = useState<string>('');

  const selected = trip.classes.find((c) => c.name === cls);
  const maxQty = Math.min(MAX_SEATS, selected?.seatsLeft ?? 0);
  const bookable = trip.bookable !== false && !!selected;

  function handleSeatChange(seats: string[], coach: string) {
    setSelectedSeats(seats);
    setSelectedCoach(coach);
    if (seats.length > 0) {
      setQty(seats.length);
    }
  }

  function handleQtyChange(newQty: number) {
    setQty(newQty);
    if (selectedSeats.length > newQty) {
      setSelectedSeats(selectedSeats.slice(0, newQty));
    }
  }

  return (
    <div className="flex-1 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href={`/search?from=${t.fromStationId._id}&to=${t.toStationId._id}&date=${trip.date}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to results
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-6">
            <Card>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><TrainFront className="size-6" /></span>
                    <div>
                      <h1 className="font-heading text-2xl font-bold">{t.name}</h1>
                      <p className="text-sm text-muted-foreground">Train #{t.number} · {formatLongDate(trip.departAt)}</p>
                    </div>
                  </div>
                </div>
                <Separator />
                <Journey from={t.fromStationId} to={t.toStationId} departAt={trip.departAt} arriveAt={trip.arriveAt} />
                <p className="text-sm text-muted-foreground">
                  Departs {t.fromStationId.name} · Arrives {t.toStationId.name}
                </p>
              </CardContent>
            </Card>

            {trip.bookable === false && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{trip.status === 'cancelled' ? 'This trip has been cancelled by the operator.' : 'This train has already departed and can no longer be booked.'}</AlertDescription>
              </Alert>
            )}

            <section>
              <h2 className="mb-3 font-heading text-lg font-semibold">Choose a class</h2>
              <div role="radiogroup" aria-label="Seat class" className="grid gap-3 sm:grid-cols-2">
                {trip.classes.map((c) => {
                  const on = c.name === cls;
                  const out = c.seatsLeft === 0;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={out || trip.bookable === false}
                      onClick={() => {
                        setCls(c.name);
                        setQty(1);
                        setSelectedSeats([]);
                        setSelectedCoach('');
                      }}
                      className={cn(
                        'relative flex items-center gap-4 rounded-xl border-2 bg-card p-4 text-left transition-all',
                        on ? 'border-primary shadow-sm ring-4 ring-primary/10' : 'border-transparent ring-1 ring-border hover:ring-primary/40',
                        out && 'cursor-not-allowed opacity-55',
                      )}
                    >
                      <span className={cn('flex size-10 items-center justify-center rounded-lg', on ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                        <Armchair className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{classLabel(c.name)}</span>
                        <span className={cn('text-sm', out ? 'font-medium text-destructive' : c.seatsLeft <= 10 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>
                          {out ? 'Sold out' : `${c.seatsLeft} of ${c.totalSeats} seats left`}
                        </span>
                      </span>
                      <span className="font-heading text-lg font-bold">{bdt(c.fare)}</span>
                      {on && <Check className="absolute right-2 top-2 size-4 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </section>

            {cls && trip.bookable !== false && (
              <section className="space-y-3">
                <SeatPicker
                  tripId={trip._id}
                  className={cls}
                  maxSeats={MAX_SEATS}
                  selectedSeats={selectedSeats}
                  onChange={handleSeatChange}
                />
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card>
              <CardContent className="space-y-5">
                <h2 className="font-heading text-lg font-semibold">Your booking</h2>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Passengers</p>
                    <p className="text-xs text-muted-foreground">Up to {MAX_SEATS} per booking</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon-sm" aria-label="Fewer seats" disabled={qty <= 1} onClick={() => handleQtyChange(qty - 1)}><Minus /></Button>
                    <span className="w-6 text-center text-lg font-semibold tabular-nums" aria-live="polite">{qty}</span>
                    <Button variant="outline" size="icon-sm" aria-label="More seats" disabled={qty >= maxQty} onClick={() => handleQtyChange(qty + 1)}><Plus /></Button>
                  </div>
                </div>
                <Separator />
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-muted-foreground">Class</dt><dd className="font-medium">{selected ? classLabel(selected.name) : '—'}</dd></div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Coach</dt>
                    <dd className="font-medium">
                      {selectedCoach ? `Coach ${selectedCoach}` : <span className="text-muted-foreground italic">Select below</span>}
                    </dd>
                  </div>
                  <div className="flex justify-between items-start gap-2">
                    <dt className="text-muted-foreground">Seats</dt>
                    <dd className="text-right">
                      {selectedSeats.length > 0 ? (
                        <div className="flex flex-wrap justify-end gap-1">
                          {selectedSeats.map((s) => (
                            <Badge key={s} variant="secondary" className="font-mono text-xs">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">None selected</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Fare × seats</dt><dd>{selected ? `${bdt(selected.fare)} × ${selectedSeats.length || qty}` : '—'}</dd></div>
                </dl>
                <div className="flex items-baseline justify-between rounded-lg bg-muted/60 px-3 py-2.5">
                  <span className="font-medium">Total</span>
                  <span className="font-heading text-2xl font-bold text-primary">{selected ? bdt(selected.fare * (selectedSeats.length || qty)) : '—'}</span>
                </div>
                <Button
                  size="lg"
                  className="h-11 w-full"
                  disabled={!bookable || selectedSeats.length === 0}
                  onClick={() => {
                    const q = selectedSeats.length;
                    const coach = selectedCoach || selectedSeats[0]?.split('-')[0] || '';
                    const seatsParam = selectedSeats.join(',');
                    router.push(`/book/${trip._id}?class=${encodeURIComponent(cls!)}&qty=${q}&coach=${encodeURIComponent(coach)}&seats=${encodeURIComponent(seatsParam)}`);
                  }}
                >
                  {selectedSeats.length === 0 ? 'Select seat(s) to continue' : 'Continue to passenger details'}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  {selectedSeats.length === 0
                    ? 'Please select your preferred coach and seat(s) on the interactive map.'
                    : 'Final price is confirmed on the next step.'}
                </p>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  );
}
