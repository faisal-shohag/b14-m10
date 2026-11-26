'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, Ticket, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { initials } from '@/lib/format';
import { ROLE_HOME, ROLE_LABEL } from '@/lib/nav';
import type { Role } from '@/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { ButtonLink } from '@/components/button-link';

export function UserNav() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <Skeleton className="size-8 rounded-full" />;
  if (!session) {
    return (
      <div className="flex items-center gap-2">
        <ButtonLink href="/login" variant="ghost">Log in</ButtonLink>
        <ButtonLink href="/register" className="hidden sm:inline-flex">Sign up</ButtonLink>
      </div>
    );
  }

  const role = (session.user.role ?? 'passenger') as Role;

  async function signOut() {
    await authClient.signOut();
    toast.success('Signed out');
    router.push('/');
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="h-9 gap-2 rounded-full px-1.5" aria-label="Account menu" />}>
        <Avatar className="size-7">
          <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">{initials(session.user.name)}</AvatarFallback>
        </Avatar>
        <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{session.user.name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-1.5 py-2">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-medium text-foreground">{session.user.name}</span>
            </span>
            <span className="truncate text-xs font-normal text-muted-foreground">{session.user.email}</span>
            <Badge variant="secondary" className="w-fit">{ROLE_LABEL[role]}</Badge>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {role !== 'passenger' && (
          <DropdownMenuItem render={<Link href={ROLE_HOME[role]} />}>
            <LayoutDashboard /> Dashboard
          </DropdownMenuItem>
        )}
        <DropdownMenuItem render={<Link href="/account/bookings" />}>
          <Ticket /> My bookings
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/account/profile" />}>
          <UserRound /> Profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
