import Link from 'next/link';
import { cn } from '@/lib/utils';

/** Train-front mark on a rounded tile; inverts on dark photo backgrounds via `light`. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8', className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M10 8.5a3.5 3.5 0 0 1 3.5-3.5h5A3.5 3.5 0 0 1 22 8.5V20a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3Z" className="fill-primary-foreground" />
      <rect x="12" y="8" width="8" height="5" rx="1.2" className="fill-primary" />
      <circle cx="13.2" cy="18.5" r="1.3" className="fill-accent-brand" />
      <circle cx="18.8" cy="18.5" r="1.3" className="fill-accent-brand" />
      <path d="M12.5 23 10 27M19.5 23l2.5 4M8 27h16" strokeWidth="1.8" strokeLinecap="round" className="stroke-primary-foreground" fill="none" />
    </svg>
  );
}

export function Logo({ href = '/', light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-heading font-bold tracking-tight" aria-label="RailBondhu home">
      <LogoMark />
      <span className={cn('text-lg', light && 'text-white')}>
        Rail<span className={light ? 'text-accent-brand' : 'text-primary'}>Bondhu</span>
      </span>
    </Link>
  );
}
