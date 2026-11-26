import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const tone: Record<string, string> = {
  // good
  paid: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  published: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  approved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  // waiting
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  draft: 'bg-muted text-muted-foreground',
  scheduled: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  passenger: 'bg-muted text-muted-foreground',
  operator: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  admin: 'bg-violet-500/15 text-violet-700 dark:text-violet-400',
  refunded: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  // bad
  failed: 'bg-red-500/15 text-red-700 dark:text-red-400',
  rejected: 'bg-red-500/15 text-red-700 dark:text-red-400',
  cancelled: 'bg-muted text-muted-foreground',
  suspended: 'bg-red-500/15 text-red-700 dark:text-red-400',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={cn('border-transparent capitalize', tone[status] ?? 'bg-muted text-muted-foreground')}>
      {status}
    </Badge>
  );
}
