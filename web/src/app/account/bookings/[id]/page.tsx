'use client';

import { use } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Printer } from 'lucide-react';
import type { Booking } from '@/types';
import { useApi } from '@/hooks/use-api';
import { Ticket } from '@/components/ticket';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { ButtonLink } from '@/components/button-link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

const NOTE: Record<string, string> = {
  pending: 'Payment for this booking has not been confirmed. Seats are held until the payment completes or is cancelled.',
  failed: 'Payment failed for this booking. No ticket was issued and the seats were released.',
  cancelled: 'This booking was cancelled. No ticket was issued and the seats were released.',
};

export default function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: b, error, loading } = useApi<Booking>(`/bookings/${id}`);

  if (loading) return <PageSkeleton rows={2} />;
  if (error || !b) return <ErrorNotice message={error || 'Booking not found'} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/account/bookings" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> All bookings
        </Link>
        {b.status === 'paid' ? (
          <Button onClick={() => window.print()}><Printer /> Print ticket</Button>
        ) : (
          <ButtonLink href={`/trips/${b.tripId._id}?class=${b.className}`} variant="outline">Book again</ButtonLink>
        )}
      </div>
      {NOTE[b.status] && (
        <Alert className="print:hidden">
          <AlertCircle />
          <AlertDescription>{NOTE[b.status]}</AlertDescription>
        </Alert>
      )}
      <Ticket booking={b} />
    </div>
  );
}
