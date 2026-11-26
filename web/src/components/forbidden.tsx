import { ShieldX } from 'lucide-react';
import { ButtonLink } from '@/components/button-link';

export function Forbidden() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <ShieldX className="size-7" />
      </span>
      <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Error 403</p>
      <h1 className="font-heading text-2xl font-bold">You don&apos;t have access to this page</h1>
      <p className="text-muted-foreground">Your account role can&apos;t open this area. If you think this is a mistake, contact an administrator.</p>
      <div className="flex gap-2">
        <ButtonLink href="/">Search trains</ButtonLink>
        <ButtonLink href="/account/bookings" variant="outline">My bookings</ButtonLink>
      </div>
    </div>
  );
}
