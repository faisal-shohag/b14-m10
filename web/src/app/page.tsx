import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CreditCard, Lock, Search, ShieldCheck, Smartphone, Ticket, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { todayInDhaka } from '@/lib/format';
import type { Station } from '@/types';
import { SearchForm } from '@/components/search-form';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { FaqAiBanner } from '@/components/chat-trigger-button';

export const dynamic = 'force-dynamic';

const ROUTES = [
  { from: 'DHK', to: 'CTG', title: 'Dhaka → Chattogram', note: 'Subarna, Sonar Bangla · from 5h 10m', img: '/images/route-chattogram.jpg' },
  { from: 'DHK', to: 'CXB', title: "Dhaka → Cox's Bazar", note: 'Overnight to the sea · 8h 50m', img: '/images/route-coxs-bazar.jpg' },
  { from: 'DHK', to: 'SYL', title: 'Dhaka → Sylhet', note: 'Through tea country · 6h 40m', img: '/images/route-sylhet.jpg' },
  { from: 'DHK', to: 'RAJ', title: 'Dhaka → Rajshahi', note: 'Silk City Express · 6h 15m', img: '/images/route-rajshahi.jpg' },
];

const STEPS = [
  { icon: Search, title: 'Search your route', text: 'Pick stations and a date. See every train, its classes, fares and live seats left.' },
  { icon: Users, title: 'Add passengers', text: 'Choose a class and up to 4 seats, then enter each passenger’s name and age.' },
  { icon: CreditCard, title: 'Pay securely', text: 'Pay with bKash, Nagad, cards or net banking through SSLCommerz.' },
  { icon: Ticket, title: 'Get your PNR', text: 'Your booking is confirmed instantly with a PNR code. Print it or show it on your phone.' },
];

const FAQ = [
  { q: 'Is my seat guaranteed once I pay?', a: 'Yes. Seats are held for you the moment you continue to payment, and we never sell more seats than a class has. If payment fails or you cancel, the seats are released for others.' },
  { q: 'What is a PNR?', a: 'A PNR (Passenger Name Record) is the 6-character code that identifies your booking. It appears on your ticket after payment succeeds.' },
  { q: 'Which payment methods are supported?', a: 'All methods offered by SSLCommerz: bKash, Nagad, Rocket, Visa, Mastercard, Amex and internet banking.' },
  { q: 'How many seats can I book at once?', a: 'Up to 4 seats in one class per booking. Book again for more passengers or a different class.' },
  { q: 'Can I pick my coach and seat number?', a: 'Yes! When choosing a train and travel class, you can select your preferred coach (KA, KHA, GA, etc.) and pick exact seats from an interactive 2x2 layout before booking and payment.' },
  { q: 'How can I get real-time assistance or travel help?', a: 'Click the chat bubble at the bottom right of any page to talk to RailBondhu AI assistant. You can ask about routes, schedules, seat classes, and platform policies anytime.' },
];

async function loadStations(): Promise<Station[]> {
  try {
    return (await api<Station[]>('/stations')).data;
  } catch {
    return [];
  }
}

export default async function Home() {
  const stations = await loadStations();
  const byCode = new Map(stations.map((s) => [s.code, s._id]));
  const routeHref = (from: string, to: string) =>
    byCode.has(from) && byCode.has(to) ? `/search?from=${byCode.get(from)}&to=${byCode.get(to)}&date=${todayInDhaka()}` : '/#search';

  return (
    <main>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#06231a]">
        <Image src="/images/hero-train.jpg" alt="Subarna Express arriving at a station in Bangladesh" fill priority sizes="100vw" className="-z-10 object-cover object-center opacity-60" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#06231a]/80 via-[#06231a]/40 to-[#06231a]/90" />
        <div className="mx-auto max-w-7xl px-4 pb-28 pt-16 sm:px-6 md:pt-24">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur">
            <BadgeCheck className="size-3.5 text-accent-brand" /> Instant PNR · Secure SSLCommerz payment
          </p>
          <h1 className="max-w-3xl font-heading text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Your train seat across Bangladesh, <span className="text-accent-brand">booked in minutes.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">
            Compare intercity trains, see live seats in every class and pay securely. No queues at the counter.
          </p>
        </div>
      </section>

      {/* Search card overlapping the hero */}
      <section id="search" className="relative z-10 mx-auto -mt-20 max-w-7xl scroll-mt-24 px-4 sm:px-6">
        <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">One-way</span>
            <span className="text-sm text-muted-foreground">Direct intercity trains</span>
          </div>
          {stations.length ? (
            <SearchForm stations={stations} />
          ) : (
            <p className="py-6 text-center text-muted-foreground">Search is temporarily unavailable. Please try again in a moment.</p>
          )}
        </div>
      </section>

      {/* Trust strip */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:grid-cols-3 sm:px-6">
        {[
          { icon: ShieldCheck, title: 'Never overbooked', text: 'Every seat is reserved atomically, so two people can never buy the last one.' },
          { icon: Lock, title: 'Secure payments', text: 'Card and mobile banking payments are processed by SSLCommerz, verified server-side.' },
          { icon: Smartphone, title: 'Paperless tickets', text: 'Your PNR ticket lives in your account. Print it or show it on your phone.' },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
            <div>
              <h3 className="font-heading font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Popular routes */}
      <section id="routes" className="scroll-mt-20 bg-muted/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Popular routes</p>
              <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight">Where are you heading today?</h2>
            </div>
            <p className="max-w-md text-muted-foreground">Today&apos;s departures on the country&apos;s busiest intercity lines.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ROUTES.map((r) => (
              <Link key={r.title} href={routeHref(r.from, r.to)} className="group relative isolate flex h-72 flex-col justify-end overflow-hidden rounded-2xl p-5 text-white shadow-sm ring-1 ring-black/5">
                <Image src={r.img} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="-z-10 object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <h3 className="font-heading text-xl font-bold">{r.title}</h3>
                <p className="mt-1 text-sm text-white/80">{r.note}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent-brand">
                  See trains <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-lg">
            <Image src="/images/kamalapur-station.jpg" alt="Kamalapur Railway Station in Dhaka" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">How it works</p>
            <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight">From search to seat in four steps</h2>
            <ol className="mt-8 space-y-6">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex gap-4">
                  <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Icon className="size-5" />
                    <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-accent-brand text-[11px] font-bold text-[#06231a]">{i + 1}</span>
                  </span>
                  <div>
                    <h3 className="font-heading font-semibold">{title}</h3>
                    <p className="mt-0.5 text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t bg-muted/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Help centre</p>
              <h2 className="mt-1 font-heading text-3xl font-bold tracking-tight">Frequently asked questions</h2>
              <p className="mt-3 text-muted-foreground">Can&apos;t find an answer? Your booking details and PNR are always in <Link href="/account/bookings" className="font-medium text-primary hover:underline">My bookings</Link>.</p>
            </div>
            <Accordion className="rounded-2xl border bg-card px-5">
              {FAQ.map((f) => (
                <AccordionItem key={f.q} value={f.q}>
                  <AccordionTrigger className="text-base">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
          <FaqAiBanner />
        </div>
      </section>
    </main>
  );
}
