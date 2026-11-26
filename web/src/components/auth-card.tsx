import Image from 'next/image';
import { CheckCircle2 } from 'lucide-react';

/** Split auth layout: form on the left, station photo with selling points on the right (desktop). */
export function AuthCard({ title, description, footer, children }: { title: string; description: string; footer: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm space-y-7">
          <div className="space-y-1.5">
            <h1 className="font-heading text-3xl font-bold tracking-tight">{title}</h1>
            <p className="text-muted-foreground">{description}</p>
          </div>
          {children}
          <p className="text-center text-sm text-muted-foreground">{footer}</p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-[#06231a] lg:block">
        <Image src="/images/kamalapur-station.jpg" alt="Kamalapur Railway Station, Dhaka" fill sizes="50vw" className="object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06231a] via-[#06231a]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 space-y-4 p-12 text-white">
          <p className="font-heading text-3xl font-bold leading-tight">Every intercity train,<br />one simple booking.</p>
          <ul className="space-y-2 text-white/85">
            {['Live seats left in every class', 'Secure payment via SSLCommerz', 'Instant PNR ticket, printable anytime'].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-accent-brand" /> {t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
