'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import {
  AlertCircle,
  Armchair,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Trip } from '@/types';
import { authClient } from '@/lib/auth-client';
import { callApi, useApi } from '@/hooks/use-api';
import { bdt, classLabel, formatLongDate, formatTime } from '@/lib/format';
import { NumberField, TextField } from '@/components/form-fields';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { SeatPicker } from '@/components/seat-picker';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface Values {
  passengers: { name: string; age: number | undefined }[];
}

export default function BookPage({ params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = use(params);
  const sp = useSearchParams();
  const cls = sp.get('class') ?? '';
  const initialCoach = sp.get('coach') ?? '';
  const rawSeats = sp.get('seats');
  const initialSeats = rawSeats ? rawSeats.split(',').filter(Boolean) : [];
  const qty = initialSeats.length > 0
    ? initialSeats.length
    : Math.min(4, Math.max(1, Number(sp.get('qty')) || 1));

  const { data: trip, error, loading } = useApi<Trip>(`/trips/${tripId}`);
  const { data: session } = authClient.useSession();

  if (loading) return <div className="mx-auto w-full max-w-5xl px-4 py-8"><PageSkeleton rows={2} /></div>;
  if (error || !trip) return <div className="mx-auto w-full max-w-5xl px-4 py-8"><ErrorNotice message={error || 'Trip not found'} /></div>;
  const selected = trip.classes.find((c) => c.name === cls);
  if (!selected) return <div className="mx-auto w-full max-w-5xl px-4 py-8"><ErrorNotice message="Please choose a class on the trip page first." /></div>;

  return (
    <BookingForm
      trip={trip}
      cls={cls}
      initialCoach={initialCoach}
      initialSeats={initialSeats}
      initialQty={qty}
      fare={selected.fare}
      defaultName={session?.user.name ?? ''}
    />
  );
}

function BookingForm({
  trip,
  cls,
  initialCoach,
  initialSeats,
  initialQty,
  fare,
  defaultName,
}: {
  trip: Trip;
  cls: string;
  initialCoach: string;
  initialSeats: string[];
  initialQty: number;
  fare: number;
  defaultName: string;
}) {
  const [redirecting, setRedirecting] = useState(false);
  const [selectedSeats, setSelectedSeats] = useState<string[]>(initialSeats);
  const [selectedCoach, setSelectedCoach] = useState<string>(
    initialCoach || (initialSeats[0]?.split('-')[0] ?? ''),
  );
  const [showSeatPicker, setShowSeatPicker] = useState<boolean>(initialSeats.length === 0);

  const activeQty = selectedSeats.length > 0 ? selectedSeats.length : initialQty;

  const { control, handleSubmit, formState: { isSubmitting } } = useForm<Values>({
    defaultValues: {
      passengers: Array.from({ length: activeQty }, (_, i) => ({
        name: i === 0 ? defaultName : '',
        age: undefined,
      })),
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'passengers' });
  const t = trip.trainId;

  function handleSeatChange(newSeats: string[], newCoach: string) {
    setSelectedSeats(newSeats);
    setSelectedCoach(newCoach);

    const targetCount = newSeats.length > 0 ? newSeats.length : 1;
    const diff = targetCount - fields.length;

    if (diff > 0) {
      for (let i = 0; i < diff; i++) {
        append({ name: fields.length + i === 0 ? defaultName : '', age: undefined });
      }
    } else if (diff < 0) {
      for (let i = 0; i < Math.abs(diff); i++) {
        remove(fields.length - 1 - i);
      }
    }
  }

  async function onSubmit({ passengers }: Values) {
    if (selectedSeats.length === 0) {
      toast.error('Please select your coach and seat(s) before proceeding to payment.');
      setShowSeatPicker(true);
      return;
    }

    if (selectedSeats.length !== passengers.length) {
      toast.error(`Please provide details for all ${selectedSeats.length} passenger(s).`);
      return;
    }

    try {
      const coach = selectedCoach || selectedSeats[0]?.split('-')[0];
      const payloadPassengers = passengers.map((p, i) => {
        const seat = selectedSeats[i];
        const pCoach = seat?.split('-')[0] || coach;
        return {
          name: p.name.trim(),
          age: p.age,
          coach: pCoach,
          seat,
        };
      });

      const res = await callApi<{ gatewayUrl: string }>('/bookings', {
        method: 'POST',
        body: {
          tripId: trip._id,
          className: cls,
          quantity: selectedSeats.length,
          coach,
          seats: selectedSeats,
          passengers: payloadPassengers,
        },
      });

      setRedirecting(true);
      toast.success('Seats held. Redirecting to secure payment…');
      window.location.assign(res.data.gatewayUrl);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not start booking');
    }
  }

  const busy = isSubmitting || redirecting;
  const currentTotal = fare * (selectedSeats.length > 0 ? selectedSeats.length : activeQty);
  const hasSeatsSelected = selectedSeats.length > 0;

  return (
    <div className="flex-1 bg-muted/30">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          href={`/trips/${trip._id}?class=${cls}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Change class or trip
        </Link>
        <h1 className="mb-6 font-heading text-2xl font-bold sm:text-3xl">Review & Passenger Details</h1>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-5">
            {/* Coach & Seats Selection Card */}
            <Card className="border-primary/20">
              <CardHeader className="bg-primary/5 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Armchair className="size-4" />
                    </span>
                    <div>
                      <CardTitle className="text-base font-bold">Selected Coach & Seats</CardTitle>
                      <CardDescription className="text-xs">
                        Class: <span className="font-semibold text-foreground">{classLabel(cls)}</span>
                        {selectedCoach && <> · Coach: <span className="font-semibold text-foreground">{selectedCoach}</span></>}
                      </CardDescription>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSeatPicker((s) => !s)}
                    className="gap-1.5 text-xs"
                  >
                    {showSeatPicker ? (
                      <>Hide seat map <ChevronUp className="size-3.5" /></>
                    ) : (
                      <>{hasSeatsSelected ? 'Change seats' : 'Select seats'} <ChevronDown className="size-3.5" /></>
                    )}
                  </Button>
                </div>

                {hasSeatsSelected ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">Chosen seats:</span>
                    {selectedSeats.map((s, idx) => (
                      <Badge key={s} className="bg-primary text-primary-foreground font-mono text-xs">
                        Passenger {idx + 1}: {s}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <Alert variant="destructive" className="mt-3 py-2">
                    <AlertCircle className="size-4" />
                    <AlertDescription className="text-xs">
                      No seats selected yet. Please pick your coach and seats below before paying.
                    </AlertDescription>
                  </Alert>
                )}
              </CardHeader>

              {showSeatPicker && (
                <CardContent className="p-4 pt-2">
                  <SeatPicker
                    tripId={trip._id}
                    className={cls}
                    maxSeats={4}
                    selectedSeats={selectedSeats}
                    onChange={handleSeatChange}
                  />
                </CardContent>
              )}
            </Card>

            {/* Passenger details */}
            <div className="space-y-4">
              {fields.map((f, i) => {
                const assignedSeat = selectedSeats[i];
                const assignedCoach = assignedSeat ? assignedSeat.split('-')[0] : selectedCoach;

                return (
                  <Card key={f.id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <UserRound className="size-4" />
                          </span>
                          Passenger {i + 1}
                        </CardTitle>

                        {assignedSeat ? (
                          <Badge variant="outline" className="font-mono text-xs text-primary border-primary/30 bg-primary/5">
                            Coach {assignedCoach} · Seat {assignedSeat}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs text-muted-foreground">
                            Seat unassigned
                          </Badge>
                        )}
                      </div>
                      <CardDescription>As written on their national ID or passport.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                      <TextField
                        control={control}
                        name={`passengers.${i}.name`}
                        label="Full name"
                        autoComplete={i === 0 ? 'name' : 'off'}
                        maxLength={60}
                        rules={{
                          validate: (v) =>
                            String(v ?? '').trim().length >= 2 || 'Enter the passenger’s full name',
                        }}
                      />
                      <NumberField
                        control={control}
                        name={`passengers.${i}.age`}
                        label="Age"
                        min={1}
                        max={120}
                        rules={{
                          required: 'Enter age',
                          min: { value: 1, message: '1 to 120' },
                          max: { value: 120, message: '1 to 120' },
                          validate: (v) => Number.isInteger(v) || 'Whole years',
                        }}
                      />
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" /> Your selected seats are atomically held upon clicking pay. If payment fails or you cancel, they are immediately released.
            </p>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card>
              <CardContent className="space-y-4">
                <h2 className="font-heading text-lg font-semibold">Trip summary</h2>
                <div>
                  <p className="font-semibold">{t.name} <span className="font-normal text-muted-foreground">#{t.number}</span></p>
                  <p className="text-sm text-muted-foreground">{formatLongDate(trip.departAt)}</p>
                </div>
                <div className="space-y-1 text-sm">
                  <p><span className="font-semibold tabular-nums">{formatTime(trip.departAt)}</span> · {t.fromStationId.name}</p>
                  <p><span className="font-semibold tabular-nums">{formatTime(trip.arriveAt)}</span> · {t.toStationId.name}</p>
                </div>
                <Separator />
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Class</dt>
                    <dd className="font-medium">{classLabel(cls)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Coach</dt>
                    <dd className="font-medium">
                      {selectedCoach ? `Coach ${selectedCoach}` : <span className="text-muted-foreground italic">None</span>}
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
                        <span className="text-destructive font-medium italic text-xs">Not selected</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Fare × seats</dt>
                    <dd>{bdt(fare)} × {selectedSeats.length > 0 ? selectedSeats.length : activeQty}</dd>
                  </div>
                </dl>
                <div className="flex items-baseline justify-between rounded-lg bg-muted/60 px-3 py-2.5">
                  <span className="font-medium">Total payable</span>
                  <span className="font-heading text-2xl font-bold text-primary">{bdt(currentTotal)}</span>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="h-11 w-full"
                  disabled={busy || !hasSeatsSelected}
                >
                  {busy ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Lock />
                  )}
                  {!hasSeatsSelected ? 'Select seat(s) to pay' : `Pay ${bdt(currentTotal)}`}
                </Button>
                <p className="text-center text-xs text-muted-foreground">You will be redirected to SSLCommerz to complete payment.</p>
              </CardContent>
            </Card>
          </aside>
        </form>
      </div>
    </div>
  );
}
