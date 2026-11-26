import Link from 'next/link';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { UserNav } from '@/components/user-nav';

const links = [
  { href: '/', label: 'Search trains' },
  { href: '/#routes', label: 'Popular routes' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#faq', label: 'Help' },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Sheet>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" />}>
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <div className="p-4"><Logo /></div>
            <nav className="flex flex-col gap-1 px-2">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">{l.label}</Link>
              ))}
              <Link href="/account/bookings" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">My bookings</Link>
            </nav>
          </SheetContent>
        </Sheet>

        <Logo />
        <nav className="ml-8 hidden items-center gap-7 text-sm font-medium md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted-foreground transition-colors hover:text-foreground">{l.label}</Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <UserNav />
        </div>
      </div>
    </header>
  );
}
