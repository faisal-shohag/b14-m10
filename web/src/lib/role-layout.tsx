import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import type { Role } from '@/types';
import { DashboardShell } from '@/components/dashboard-shell';
import { Forbidden } from '@/components/forbidden';

/**
 * Server-side guard + shell for /account, /operator and /admin.
 * UX only: the API checks the role on every request.
 */
export async function RoleLayout({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login');
  const role = (session.user.role ?? 'passenger') as Role;
  return <DashboardShell role={role}>{allow.includes(role) ? children : <Forbidden />}</DashboardShell>;
}
