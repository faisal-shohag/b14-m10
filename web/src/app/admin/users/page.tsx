'use client';

import { useState } from 'react';
import { Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import type { Profile, Role } from '@/types';
import { authClient } from '@/lib/auth-client';
import { callApi, useApi } from '@/hooks/use-api';
import { formatDate } from '@/lib/format';
import { ROLE_LABEL } from '@/lib/nav';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { Paginator } from '@/components/paginator';
import { ConfirmDialog } from '@/components/action-dialogs';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const ROLES: Role[] = ['passenger', 'operator', 'admin'];
const ROLE_ITEMS = ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }));

export default function UsersPage() {
  const me = authClient.useSession().data?.user.id;
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<{ user: Profile; role: Role } | null>(null);
  const qs = new URLSearchParams({ page: String(page), limit: '20', ...(q.trim() && { q: q.trim() }), ...(role && { role }) });
  const { data, meta, error, loading, reload } = useApi<Profile[]>(`/admin/users?${qs}`);

  return (
    <>
      <PageHeader title="Users" description="Search accounts and change roles. Promote a passenger to operator to let them add trains." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={role} onValueChange={(v) => { setRole(v as string); setPage(1); }}>
          <TabsList>
            <TabsTrigger value="">All</TabsTrigger>
            {ROLES.map((r) => <TabsTrigger key={r} value={r}>{ROLE_LABEL[r]}s</TabsTrigger>)}
          </TabsList>
        </Tabs>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Name or email" className="pl-9" aria-label="Search users" />
        </div>
      </div>

      {loading && !data ? <PageSkeleton rows={0} /> : error ? <ErrorNotice message={error} /> : !data?.length ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">Name</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead><TableHead>Joined</TableHead><TableHead className="pr-4">Role</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((u) => (
                <TableRow key={u._id}>
                  <TableCell className="pl-4 font-medium">{u.name}{u._id === me && <span className="ml-1 text-xs text-muted-foreground">(you)</span>}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell className="text-muted-foreground">{u.phone || '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                  <TableCell className="pr-4">
                    <Select items={ROLE_ITEMS} value={u.role} disabled={u._id === me} onValueChange={(v) => v && v !== u.role && setPending({ user: u, role: v as Role })}>
                      <SelectTrigger className="w-36" aria-label={`Role of ${u.name}`}><SelectValue /></SelectTrigger>
                      <SelectContent>{ROLE_ITEMS.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      <Paginator meta={meta} onPage={setPage} />

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title="Change role?"
        description={pending ? <>Make <b>{pending.user.name}</b> a <b>{ROLE_LABEL[pending.role]}</b>? This takes effect immediately.</> : ''}
        confirmLabel="Change role"
        onConfirm={async () => {
          try {
            await callApi(`/admin/users/${pending!.user._id}/role`, { method: 'PATCH', body: { role: pending!.role } });
            toast.success(`${pending!.user.name} is now ${ROLE_LABEL[pending!.role]}`);
            await reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not change role');
          }
        }}
      />
    </>
  );
}
