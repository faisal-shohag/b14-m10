'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ArrowLeftRight, CalendarDays, MapPin, Search, TicketCheck } from 'lucide-react';
import { toast } from 'sonner';
import type { Station } from '@/types';
import { CLASS_LABEL, todayInDhaka } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface SearchValues {
  from?: string;
  to?: string;
  date?: string;
  class?: string;
}

const ANY = '__any';
const CLASS_OPTIONS = [
  { value: ANY, label: 'Any class' },
  ...Object.entries(CLASS_LABEL).map(([value, label]) => ({ value, label })),
];

function parseDateParam(dateParam?: string): Date {
  if (dateParam) {
    const parts = dateParam.split('-').map(Number);
    if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
  }
  const todayStr = todayInDhaka();
  const [y, m, d] = todayStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDateParam(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function StationSelect({
  id,
  label,
  value,
  onChange,
  stations,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  stations: Station[];
}) {
  const items = stations.map((s) => ({ value: s._id, label: `${s.city} (${s.code})` }));
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <Label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      <Select items={items} value={value || null} onValueChange={(v) => onChange((v as string) ?? '')}>
        <SelectTrigger id={id} className="h-12 w-full text-base data-[size=default]:h-12">
          <MapPin className="size-4 shrink-0 text-primary" />
          <SelectValue placeholder="Select station" />
        </SelectTrigger>
        <SelectContent>
          {stations.map((s) => (
            <SelectItem key={s._id} value={s._id}>
              <span className="font-medium">{s.city}</span>
              <span className="text-muted-foreground"> · {s.name} ({s.code})</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function StationsGroup({
  from,
  to,
  onFromChange,
  onToChange,
  onSwap,
  stations,
}: {
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  onSwap: () => void;
  stations: Station[];
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:items-end sm:gap-2">
      <StationSelect id="from" label="From" value={from} onChange={onFromChange} stations={stations} />
      <div className="flex h-8 items-center justify-center -my-1 sm:h-12 sm:my-0 sm:self-end">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0 cursor-pointer rounded-full border-border bg-background shadow-xs transition-transform duration-200 hover:border-primary hover:text-primary active:scale-95 rotate-90 sm:size-10 sm:rotate-0"
          aria-label="Swap from and to stations"
          onClick={onSwap}
        >
          <ArrowLeftRight className="size-4" />
        </Button>
      </div>
      <StationSelect id="to" label="To" value={to} onChange={onToChange} stations={stations} />
    </div>
  );
}

/** From / to / date / class. `variant="hero"` is the big home-page card, `compact` sits above results. */
export function SearchForm({
  stations,
  initial = {},
  variant = 'hero',
}: {
  stations: Station[];
  initial?: SearchValues;
  variant?: 'hero' | 'compact';
}) {
  const router = useRouter();
  const [from, setFrom] = useState(initial.from ?? '');
  const [to, setTo] = useState(initial.to ?? '');
  const [selectedDate, setSelectedDate] = useState<Date>(() => parseDateParam(initial.date));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [cls, setCls] = useState(initial.class ?? ANY);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to) return void toast.error('Choose where you are travelling from and to');
    if (from === to) return void toast.error('From and to stations must be different');
    if (!selectedDate) return void toast.error('Choose a travel date');
    const date = formatDateParam(selectedDate);
    const q = new URLSearchParams({ from, to, date });
    if (cls !== ANY) q.set('class', cls);
    router.push(`/search?${q}`);
  }

  const compact = variant === 'compact';

  return (
    <form
      onSubmit={submit}
      className={cn(
        'grid items-end gap-3',
        compact
          ? 'grid-cols-1 md:grid-cols-[1fr_1fr_auto] lg:grid-cols-[2fr_1.1fr_1fr_auto]'
          : 'grid-cols-1 md:grid-cols-[1fr_1fr_auto] lg:grid-cols-[2fr_1.1fr_1fr_auto]',
      )}
    >
      {/* Stations Group: From, Swap, To */}
      <div className="min-w-0 md:col-span-3 lg:col-span-1">
        <StationsGroup
          from={from}
          to={to}
          onFromChange={setFrom}
          onToChange={setTo}
          onSwap={() => {
            setFrom(to);
            setTo(from);
          }}
          stations={stations}
        />
      </div>

      {/* Journey date */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <Label htmlFor="journey-date" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Journey date
        </Label>
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger
            id="journey-date"
            type="button"
            className={cn(
              'flex h-12 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-input bg-transparent px-3 text-left text-base transition-colors outline-none select-none hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50 data-[size=default]:h-12',
              !selectedDate && 'text-muted-foreground',
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-primary" />
            <span className="flex-1 truncate">
              {selectedDate ? format(selectedDate, 'EEE, d MMM yyyy') : 'Select date'}
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d) => {
                if (d) {
                  setSelectedDate(d);
                  setCalendarOpen(false);
                }
              }}
              disabled={(d) => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                return d < today;
              }}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Class */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <Label htmlFor="class" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Class
        </Label>
        <Select items={CLASS_OPTIONS} value={cls} onValueChange={(v) => setCls((v as string) ?? ANY)}>
          <SelectTrigger id="class" className="h-12 w-full text-base data-[size=default]:h-12">
            <TicketCheck className="size-4 shrink-0 text-primary" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CLASS_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Submit button */}
      <Button
        type="submit"
        size="lg"
        className="h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 px-6 text-base font-semibold shadow-xs md:w-auto"
      >
        <Search className="size-4" />
        <span>{compact ? 'Update' : 'Search trains'}</span>
      </Button>
    </form>
  );
}
