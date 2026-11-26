'use client';

import { useMemo, useState } from 'react';
import { Armchair, Check, Info, Lock, TrainFront } from 'lucide-react';
import { toast } from 'sonner';
import type { CoachSeat, TripSeatsResponse } from '@/types';
import { useApi } from '@/hooks/use-api';
import { classLabel } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface SeatPickerProps {
  tripId: string;
  className: string;
  maxSeats: number;
  selectedSeats: string[];
  onChange: (seats: string[], coach: string) => void;
}

export function SeatPicker({
  tripId,
  className,
  maxSeats,
  selectedSeats,
  onChange,
}: SeatPickerProps) {
  const { data, loading, error } = useApi<TripSeatsResponse>(
    tripId ? `/trips/${tripId}/seats?class=${encodeURIComponent(className)}` : null,
  );

  const coaches = useMemo(() => data?.coaches ?? [], [data?.coaches]);
  const [userSelectedCoach, setUserSelectedCoach] = useState<string | null>(null);

  const coachOfFirstSeat = selectedSeats[0]?.split('-')[0];
  const activeCoach =
    (userSelectedCoach ? coaches.find((c) => c.name === userSelectedCoach) : undefined) ??
    (coachOfFirstSeat ? coaches.find((c) => c.name === coachOfFirstSeat) : undefined) ??
    coaches[0];

  function toggleSeat(seat: CoachSeat) {
    if (seat.booked) {
      toast.error(`Seat ${seat.id} is already booked.`);
      return;
    }

    const isSelected = selectedSeats.includes(seat.id);

    if (isSelected) {
      const next = selectedSeats.filter((id) => id !== seat.id);
      onChange(next, activeCoach?.name ?? '');
    } else {
      if (selectedSeats.length >= maxSeats) {
        toast.info(`You can select at most ${maxSeats} seat${maxSeats > 1 ? 's' : ''}.`);
        return;
      }
      // If user picks a seat in a different coach, switch coach and reset
      const currentCoachOfSelected = selectedSeats[0]?.split('-')[0];
      if (selectedSeats.length > 0 && currentCoachOfSelected && currentCoachOfSelected !== seat.coach) {
        toast.info(`Switched coach to ${seat.coach}. Reset previous selection.`);
        setUserSelectedCoach(seat.coach);
        onChange([seat.id], seat.coach);
        return;
      }
      const next = [...selectedSeats, seat.id];
      setUserSelectedCoach(seat.coach);
      onChange(next, seat.coach);
    }
  }

  if (loading) {
    return (
      <Card className="overflow-hidden border">
        <CardHeader className="bg-muted/30 pb-3">
          <CardTitle className="text-base font-semibold">Loading coach & seat layout…</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 16 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !coaches.length) {
    return (
      <Card className="border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        <p className="flex items-center gap-2 font-medium">
          <Info className="size-4" /> Could not load seat map.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border shadow-xs">
      <CardHeader className="border-b bg-muted/20 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 font-heading text-lg font-bold">
              <Armchair className="size-5 text-primary" />
              Choose Coach & Seats
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Class: <span className="font-semibold text-foreground">{classLabel(className)}</span> · Select up to {maxSeats} seat{maxSeats > 1 ? 's' : ''}
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {selectedSeats.length} of {maxSeats} selected
          </Badge>
        </div>

        {/* Coach tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {coaches.map((c) => {
            const isCurrent = c.name === activeCoach?.name;
            const availableCount = c.seats.filter((s) => !s.booked).length;
            const hasSelectedInCoach = c.seats.some((s) => selectedSeats.includes(s.id));
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => setUserSelectedCoach(c.name)}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer',
                  isCurrent
                    ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                    : 'border-border bg-card text-foreground hover:bg-muted',
                )}
              >
                <span>Coach {c.name}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] tabular-nums',
                    isCurrent ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {availableCount} left
                </span>
                {hasSelectedInCoach && (
                  <span className="size-2 rounded-full bg-accent-brand" title="Has selected seats" />
                )}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="space-y-5 p-5">
        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground border-b pb-4">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md border border-border bg-card font-medium text-foreground">
              12
            </span>
            <span>Available</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary font-medium text-primary-foreground shadow-xs">
              <Check className="size-3.5" />
            </span>
            <span>Selected</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-muted text-muted-foreground/60 opacity-60">
              <Lock className="size-3.5" />
            </span>
            <span>Booked</span>
          </div>
        </div>

        {/* Coach compartment container */}
        <div className="relative mx-auto max-w-lg rounded-2xl border-2 border-dashed border-border bg-muted/20 p-4">
          <div className="mb-4 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <TrainFront className="size-4 text-primary" />
              Coach {activeCoach?.name}
            </span>
            <span className="text-[11px] font-normal text-muted-foreground">
              Engine direction ➔
            </span>
          </div>

          {/* Seat Grid: 4 columns with aisle between column 2 and 3 */}
          <div className="space-y-2.5">
            {/* Column labels */}
            <div className="grid grid-cols-[1fr_1fr_2rem_1fr_1fr] text-center text-[10px] font-semibold text-muted-foreground">
              <span>Window</span>
              <span>Aisle</span>
              <span className="text-muted-foreground/40 font-mono">║</span>
              <span>Aisle</span>
              <span>Window</span>
            </div>

            {/* Rows */}
            {Array.from({ length: Math.ceil((activeCoach?.seats.length ?? 0) / 4) }).map((_, rowIdx) => {
              const s1 = activeCoach?.seats[rowIdx * 4];
              const s2 = activeCoach?.seats[rowIdx * 4 + 1];
              const s3 = activeCoach?.seats[rowIdx * 4 + 2];
              const s4 = activeCoach?.seats[rowIdx * 4 + 3];

              return (
                <div
                  key={rowIdx}
                  className="grid grid-cols-[1fr_1fr_2rem_1fr_1fr] items-center gap-2 text-center"
                >
                  {s1 ? <SeatButton seat={s1} selected={selectedSeats.includes(s1.id)} onToggle={toggleSeat} /> : <div />}
                  {s2 ? <SeatButton seat={s2} selected={selectedSeats.includes(s2.id)} onToggle={toggleSeat} /> : <div />}
                  <span className="text-center font-mono text-[10px] text-muted-foreground/30">
                    {rowIdx + 1}
                  </span>
                  {s3 ? <SeatButton seat={s3} selected={selectedSeats.includes(s3.id)} onToggle={toggleSeat} /> : <div />}
                  {s4 ? <SeatButton seat={s4} selected={selectedSeats.includes(s4.id)} onToggle={toggleSeat} /> : <div />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected seats bottom readout */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary/5 p-3.5 border border-primary/20 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-primary">Selected:</span>
            {selectedSeats.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {selectedSeats.map((s) => (
                  <Badge key={s} className="bg-primary text-primary-foreground font-mono text-xs">
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground text-xs italic">
                No seats selected yet. Click on available seats above.
              </span>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            Coach: <span className="font-semibold text-foreground">{activeCoach?.name}</span>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function SeatButton({
  seat,
  selected,
  onToggle,
}: {
  seat: CoachSeat;
  selected: boolean;
  onToggle: (s: CoachSeat) => void;
}) {
  return (
    <button
      type="button"
      disabled={seat.booked}
      onClick={() => onToggle(seat)}
      aria-label={`Seat ${seat.id}${seat.booked ? ' (Booked)' : selected ? ' (Selected)' : ''}`}
      className={cn(
        'group relative flex h-11 w-full flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-all duration-150 outline-none select-none',
        seat.booked
          ? 'cursor-not-allowed border-transparent bg-muted/60 text-muted-foreground/40 opacity-50'
          : selected
            ? 'cursor-pointer border-primary bg-primary text-primary-foreground shadow-xs ring-2 ring-primary/20'
            : 'cursor-pointer border-border bg-card text-foreground shadow-2xs hover:border-primary/50 hover:bg-primary/5',
      )}
    >
      <span className="tabular-nums font-mono text-xs">
        {String(seat.number).padStart(2, '0')}
      </span>
      <span
        className={cn(
          'text-[9px] font-medium tracking-tight',
          selected ? 'text-primary-foreground/90' : 'text-muted-foreground',
        )}
      >
        {seat.id}
      </span>
      {selected && (
        <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-accent-brand text-[#06231a] shadow-xs">
          <Check className="size-2.5 stroke-[3]" />
        </span>
      )}
      {seat.booked && (
        <span className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-muted-foreground/30 text-muted-foreground">
          <Lock className="size-2" />
        </span>
      )}
    </button>
  );
}
