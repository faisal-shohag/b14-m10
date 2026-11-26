import { TrainFront } from 'lucide-react';
import type { Station } from '@/types';
import { duration, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';

/** 16:30 Dhaka ——— 5h 10m ——— 21:40 Chattogram */
export function Journey({ from, to, departAt, arriveAt, className }: { from: Station; to: Station; departAt: string; arriveAt: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="min-w-0">
        <p className="font-heading text-2xl font-bold tabular-nums leading-none">{formatTime(departAt)}</p>
        <p className="mt-1 truncate text-sm text-muted-foreground">{from.city} <span className="text-xs">({from.code})</span></p>
      </div>
      <div className="flex min-w-16 flex-1 flex-col items-center gap-1 px-1">
        <span className="text-xs font-medium text-muted-foreground">{duration(departAt, arriveAt)}</span>
        <div className="relative flex w-full items-center">
          <span className="size-2 rounded-full border-2 border-primary" />
          <span className="h-px flex-1 border-t-2 border-dashed border-primary/40" />
          <TrainFront className="mx-1 size-4 text-primary" />
          <span className="h-px flex-1 border-t-2 border-dashed border-primary/40" />
          <span className="size-2 rounded-full bg-primary" />
        </div>
        <span className="text-[11px] text-muted-foreground">Direct</span>
      </div>
      <div className="min-w-0 text-right">
        <p className="font-heading text-2xl font-bold tabular-nums leading-none">{formatTime(arriveAt)}</p>
        <p className="mt-1 truncate text-sm text-muted-foreground">{to.city} <span className="text-xs">({to.code})</span></p>
      </div>
    </div>
  );
}
