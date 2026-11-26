'use client';

import { usePathname } from 'next/navigation';

const DASHBOARD = /^\/(account|operator|admin)(\/|$)/;

/** Hides the marketing header/footer on dashboard routes, which bring their own sidebar layout. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return DASHBOARD.test(usePathname()) ? null : <>{children}</>;
}
