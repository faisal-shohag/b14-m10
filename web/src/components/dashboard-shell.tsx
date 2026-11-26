'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { NAV, ROLE_LABEL } from '@/lib/nav';
import type { Role } from '@/types';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { UserNav } from '@/components/user-nav';
import { Separator } from '@/components/ui/separator';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar,
} from '@/components/ui/sidebar';

const ALL = Object.values(NAV).flat().flatMap((g) => g.items);

/** Most specific nav entry matching the current path ("/admin" must not light up on "/admin/users"). */
function currentHref(path: string) {
  return ALL.map((i) => i.href)
    .filter((h) => path === h || path.startsWith(`${h}/`))
    .sort((a, b) => b.length - a.length)[0];
}

function AppSidebar({ role }: { role: Role }) {
  const path = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const active = currentHref(path);
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b px-3">
        <div className="group-data-[collapsible=icon]:hidden"><Logo /></div>
      </SidebarHeader>
      <SidebarContent>
        {NAV[role].map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu aria-label={group.label}>
                {group.items.map(({ href, label, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      isActive={active === href}
                      tooltip={label}
                      render={<Link href={href} aria-current={active === href ? 'page' : undefined} onClick={() => isMobile && setOpenMobile(false)} />}
                    >
                      <Icon />
                      <span>{label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Search trains" render={<Link href="/" />}>
              <Search />
              <span>Search trains</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const path = usePathname();
  const href = currentHref(path);
  const label = ALL.find((i) => i.href === href)?.label ?? ROLE_LABEL[role];
  return (
    <SidebarProvider>
      <AppSidebar role={role} />
      <SidebarInset className="min-w-0 bg-muted/30">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur print:hidden">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 h-5" />
          <span className="text-sm font-medium">{label}</span>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <UserNav />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
