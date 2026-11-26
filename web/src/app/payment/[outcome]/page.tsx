'use client';

import { Suspense, use, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, Loader2, Printer, XCircle } from 'lucide-react';
import type { Booking } from '@/types';
import { callApi } from '@/hooks/use-api';
import { ButtonLink } from '@/components/button-link';
import { Ticket } from '@/components/ticket';
import { Button } from '@/components/ui/button';

/**
 * The gateway redirect is UI only: the booking status comes from our API,
 * which already validated the payment with SSLCommerz before redirecting here.
 */
function Result({ outcome }: { outcome: string }) {
  const tranId = useSearchParams().get('tran_id');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    if (!tranId) return;
    let tries = 0;
    let stop = false;
    const tick = async () => {
      tries++;
      try {
        const { data } = await callApi<Booking>(`/bookings/by-tran/${encodeURIComponent(tranId)}`);
        if (!stop) setBooking(data);
        if (data.status !== 'pending') return;
      } catch { /* retry */ }
      if (tries >= 10) return void setGaveUp(true);
      if (!stop) setTimeout(tick, 1500);
    };
    tick();
    return () => { stop = true; };
  }, [tranId]);

  const status = booking?.status;
  const tripLink = booking ? `/trips/${booking.tripId._id}?class=${booking.className}` : '/';

  if (status === 'paid') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col items-center gap-3 text-center print:hidden">
          <span className="flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600"><CheckCircle2 className="size-8" /></span>
          <h1 className="font-heading text-3xl font-bold">Booking confirmed</h1>
          <p className="text-muted-foreground">Your PNR is <span className="font-mono font-bold text-foreground">{booking!.pnr}</span>. Have a pleasant journey!</p>
        </div>
        <Ticket booking={booking!} />
        <div className="flex flex-wrap justify-center gap-2 print:hidden">
          <Button onClick={() => window.print()}><Printer /> Print ticket</Button>
          <ButtonLink href="/account/bookings" variant="outline">My bookings</ButtonLink>
        </div>
      </div>
    );
  }

  const failed = status === 'failed' || status === 'cancelled' || (!booking && outcome !== 'success' && gaveUp);
  if (failed || (status === undefined && outcome !== 'success' && !tranId)) {
    const cancelled = status === 'cancelled' || outcome === 'cancel';
    return (
      <Panel
        icon={<XCircle className="size-8" />}
        tone="bg-red-500/10 text-red-600"
        title={cancelled ? 'Payment cancelled' : 'Payment failed'}
        text={cancelled ? 'You cancelled the payment. No money was taken and your held seats were released.' : 'The payment did not go through. No money was taken and your held seats were released. You can try again.'}
        actions={<><ButtonLink href={tripLink}>Try again</ButtonLink><ButtonLink href="/" variant="outline">New search</ButtonLink></>}
      />
    );
  }

  if (gaveUp || (status === 'pending' && outcome !== 'success')) {
    return (
      <Panel
        icon={<Clock className="size-8" />}
        tone="bg-amber-500/15 text-amber-600"
        title="Still confirming your payment"
        text="We have not received confirmation from the payment gateway yet. Check My bookings in a few minutes. You will not be charged twice."
        actions={<ButtonLink href="/account/bookings">Go to my bookings</ButtonLink>}
      />
    );
  }

  return (
    <Panel
      icon={<Loader2 className="size-8 animate-spin" />}
      tone="bg-primary/10 text-primary"
      title="Confirming your payment…"
      text="Please keep this page open while we confirm your booking with the bank."
    />
  );
}

function Panel({ icon, tone, title, text, actions }: { icon: React.ReactNode; tone: string; title: string; text: string; actions?: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border bg-card p-8 text-center shadow-[var(--shadow-card)]">
      <span className={`flex size-14 items-center justify-center rounded-full ${tone}`}>{icon}</span>
      <h1 className="font-heading text-2xl font-bold">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
      {actions && <div className="flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}

export default function PaymentResultPage({ params }: { params: Promise<{ outcome: string }> }) {
  const { outcome } = use(params);
  return (
    <div className="flex-1 bg-muted/30">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <Suspense fallback={null}><Result outcome={outcome} /></Suspense>
      </div>
    </div>
  );
}
