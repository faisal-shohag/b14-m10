'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Building2, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Station } from '@/types';
import { callApi, useApi } from '@/hooks/use-api';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { TextField } from '@/components/form-fields';
import { ConfirmDialog } from '@/components/action-dialogs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type Values = Pick<Station, 'name' | 'city' | 'code'>;

function StationDialog({ station, open, onClose, onSaved }: { station: Station | null; open: boolean; onClose: () => void; onSaved: () => void }) {
  const { control, handleSubmit, formState: { isSubmitting } } = useForm<Values>({ values: { name: station?.name ?? '', city: station?.city ?? '', code: station?.code ?? '' } });

  async function onSubmit(v: Values) {
    try {
      const body = { name: v.name.trim(), city: v.city.trim(), code: v.code.trim().toUpperCase() };
      if (station) await callApi(`/admin/stations/${station._id}`, { method: 'PATCH', body });
      else await callApi('/admin/stations', { method: 'POST', body });
      toast.success(station ? 'Station updated' : 'Station created');
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save');
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !isSubmitting && onClose()}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <DialogHeader><DialogTitle>{station ? 'Edit station' : 'New station'}</DialogTitle></DialogHeader>
          <FieldGroup>
            <TextField control={control} name="name" label="Station name" placeholder="Kamalapur Railway Station" maxLength={80} rules={{ validate: (v) => v.trim().length >= 1 || 'Required' }} />
            <TextField control={control} name="city" label="City" placeholder="Dhaka" maxLength={80} rules={{ validate: (v) => v.trim().length >= 1 || 'Required' }} />
            <TextField control={control} name="code" label="Code" placeholder="DHK" maxLength={6} description="2 to 6 letters, unique." rules={{ pattern: { value: /^[A-Za-z0-9]{2,6}$/, message: '2 to 6 letters or digits' } }} />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />} Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function StationsPage() {
  const [q, setQ] = useState('');
  const { data, error, loading, reload } = useApi<Station[]>(`/stations${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  const [editing, setEditing] = useState<Station | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Station | null>(null);

  return (
    <>
      <PageHeader title="Stations" description="Stations operators can use as departure and arrival points." actions={<Button onClick={() => setCreating(true)}><Plus /> New station</Button>} />
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, city or code" className="pl-9" aria-label="Search stations" />
      </div>
      {loading && !data ? <PageSkeleton rows={0} /> : error ? <ErrorNotice message={error} /> : !data?.length ? (
        <EmptyState icon={Building2} title="No stations" description={q ? 'No station matches your search.' : 'Add the first station to get started.'} />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">Code</TableHead><TableHead>Name</TableHead><TableHead>City</TableHead><TableHead className="pr-4 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((s) => (
                <TableRow key={s._id}>
                  <TableCell className="pl-4 font-mono font-semibold">{s.code}</TableCell>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.city}</TableCell>
                  <TableCell className="pr-4 text-right">
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil /></Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${s.name}`} className="text-destructive" onClick={() => setDeleting(s)}><Trash2 /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <StationDialog station={editing} open={creating || !!editing} onClose={() => { setCreating(false); setEditing(null); }} onSaved={reload} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="Stations used by any train cannot be deleted."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          try {
            await callApi(`/admin/stations/${deleting!._id}`, { method: 'DELETE' });
            toast.success('Station deleted');
            await reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not delete');
          }
        }}
      />
    </>
  );
}
