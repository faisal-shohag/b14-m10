import { TrainFront } from 'lucide-react';
import type { Booking } from '@/types';
import { bdt, classLabel, formatDateTime, formatLongDate, formatTime, duration } from '@/lib/format';
import { LogoMark } from '@/components/logo';
import { StatusBadge } from '@/components/status-badge';

/** The ticket: a paid booking with its PNR. Print-friendly (browser print). */
export function Ticket({ booking }: { booking: Booking }) {
  const trip = booking.tripId;
  const t = trip.trainId;
  return (
    <article className="overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-card)] print:shadow-none" aria-label="Train ticket">
      <header className="flex items-center justify-between bg-primary px-6 py-4 text-primary-foreground print:bg-white print:text-black">
        <div className="flex items-center gap-2 font-heading text-lg font-bold">
          <LogoMark className="size-7" /> RailBondhu e-ticket
        </div>
        <StatusBadge status={booking.status} />
      </header>

      <div className="grid md:grid-cols-[1fr_auto_15rem]">
        <div className="space-y-6 p-6">
          <div className="flex items-center gap-3">
            <TrainFront className="size-6 text-primary" />
            <div>
              <p className="font-heading text-xl font-bold">{t.name}</p>
              <p className="text-sm text-muted-foreground">Train #{t.number} · {classLabel(booking.className)}</p>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">From</p>
              <p className="font-heading text-3xl font-bold">{t.fromStationId.code}</p>
              <p className="text-sm">{t.fromStationId.name}</p>
              <p className="mt-1 font-semibold tabular-nums">{formatTime(trip.departAt)}</p>
            </div>
            <div className="text-center text-xs text-muted-foreground">
              <div className="mb-1 h-px w-16 border-t-2 border-dashed border-primary/40" />
              {duration(trip.departAt, trip.arriveAt)}
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">To</p>
              <p className="font-heading text-3xl font-bold">{t.toStationId.code}</p>
              <p className="text-sm">{t.toStationId.name}</p>
              <p className="mt-1 font-semibold tabular-nums">{formatTime(trip.arriveAt)}</p>
            </div>
          </div>

          <p className="text-sm"><span className="text-muted-foreground">Journey date:</span> <span className="font-medium">{formatLongDate(trip.departAt)}</span></p>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 font-medium">#</th>
                <th className="py-2 font-medium">Passenger</th>
                <th className="py-2 font-medium">Coach</th>
                <th className="py-2 font-medium">Seat</th>
                <th className="py-2 text-right font-medium">Age</th>
              </tr>
            </thead>
            <tbody>
              {booking.passengers.map((p, i) => {
                const assignedSeat = p.seat || booking.seats?.[i] || '—';
                const assignedCoach = p.coach || (assignedSeat !== '—' ? assignedSeat.split('-')[0] : booking.coach) || '—';
                return (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2 text-muted-foreground">{i + 1}</td>
                    <td className="py-2 font-medium">{p.name}</td>
                    <td className="py-2 font-mono font-medium text-foreground">{assignedCoach}</td>
                    <td className="py-2 font-mono font-bold text-primary">{assignedSeat}</td>
                    <td className="py-2 text-right tabular-nums">{p.age}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* perforation */}
        <div className="ticket-perforation hidden w-4 bg-muted md:block print:block" aria-hidden="true" />

        <aside className="flex flex-col justify-between gap-6 border-t border-dashed bg-muted/40 p-6 md:border-t-0">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">PNR</p>
            <p className="font-mono text-4xl font-bold tracking-[0.2em] text-primary">{booking.pnr ?? '------'}</p>
          </div>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-xs text-muted-foreground">Class</dt><dd className="font-medium">{classLabel(booking.className)}</dd></div>
            {booking.coach && <div><dt className="text-xs text-muted-foreground">Coach</dt><dd className="font-semibold text-foreground">Coach {booking.coach}</dd></div>}
            {booking.seats && booking.seats.length > 0 && (
              <div>
                <dt className="text-xs text-muted-foreground">Seats ({booking.quantity})</dt>
                <dd className="font-mono font-bold text-primary">{booking.seats.join(', ')}</dd>
              </div>
            )}
            <div><dt className="text-xs text-muted-foreground">Total paid</dt><dd className="font-heading text-lg font-bold">{bdt(booking.total)}</dd></div>
            {booking.paidAt && <div><dt className="text-xs text-muted-foreground">Paid on</dt><dd>{formatDateTime(booking.paidAt)}</dd></div>}
            <div><dt className="text-xs text-muted-foreground">Transaction</dt><dd className="break-all font-mono text-xs">{booking.tranId}</dd></div>
          </dl>
        </aside>
      </div>
      <footer className="border-t px-6 py-3 text-xs text-muted-foreground">
        Carry a photo ID matching a passenger name. Please occupy your assigned coach and seats. Ticket valid only for the train and date shown.
      </footer>
    </article>
  );
}
