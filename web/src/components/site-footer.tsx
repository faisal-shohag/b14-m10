import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Logo } from '@/components/logo';

export function SiteFooter() {
  return (
    <footer className="border-t bg-[#06231a] text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="space-y-4 md:col-span-2">
          <Logo light />
          <p className="max-w-sm text-sm leading-relaxed text-white/65">
            Book intercity train seats across Bangladesh in a few taps. Real-time seat availability, secure payment and an instant PNR ticket.
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-white/60">
            <span className="flex items-center gap-1.5"><Lock className="size-3.5" /> Payments by SSLCommerz</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5" /> No overbooking, ever</span>
          </div>
        </div>
        <nav className="space-y-2.5 text-sm" aria-label="Travel">
          <p className="font-heading font-semibold text-white">Travel</p>
          <Link href="/" className="block hover:text-white">Search trains</Link>
          <Link href="/account/bookings" className="block hover:text-white">My bookings</Link>
          <Link href="/register" className="block hover:text-white">Create an account</Link>
        </nav>
        <nav className="space-y-2.5 text-sm" aria-label="Legal">
          <p className="font-heading font-semibold text-white">Company</p>
          <Link href="/privacy" className="block hover:text-white">Privacy policy</Link>
          <Link href="/terms" className="block hover:text-white">Terms of service</Link>
          <Link href="/refund-policy" className="block hover:text-white">Refund policy</Link>
        </nav>
      </div>
      <Separator className="bg-white/10" />
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-white/50 sm:flex-row sm:justify-between sm:px-6">
        <p>© {new Date().getFullYear()} RailBondhu. Independent booking platform, not affiliated with Bangladesh Railway.</p>
        <p>Photos: Wikimedia Commons contributors (CC BY-SA / CC BY / CC0).</p>
      </div>
    </footer>
  );
}
