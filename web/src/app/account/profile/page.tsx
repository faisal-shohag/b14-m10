'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Profile } from '@/types';
import { callApi, useApi } from '@/hooks/use-api';
import { formatDate } from '@/lib/format';
import { ROLE_LABEL } from '@/lib/nav';
import { BD_PHONE } from '@/lib/validators';
import { TextField } from '@/components/form-fields';
import { PageHeader } from '@/components/page-header';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';

interface Values { name: string; phone: string }

export default function ProfilePage() {
  const router = useRouter();
  const { data, error, loading, reload } = useApi<Profile>('/users/me');
  const { control, handleSubmit, reset, formState: { isSubmitting, isDirty } } = useForm<Values>({ defaultValues: { name: '', phone: '' } });

  useEffect(() => {
    if (data) reset({ name: data.name, phone: data.phone ?? '' });
  }, [data, reset]);

  async function onSubmit(v: Values) {
    try {
      await callApi('/users/me', { method: 'PATCH', body: { name: v.name.trim(), phone: v.phone.trim() } });
      toast.success('Profile updated');
      await reload();
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save');
    }
  }

  if (loading && !data) return <PageSkeleton rows={1} />;
  if (error || !data) return <ErrorNotice message={error || 'Could not load profile'} />;

  return (
    <>
      <PageHeader title="Profile" description="Your contact details. We pass your phone to the payment gateway for verification." />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>Personal details</CardTitle>
            <CardDescription>Email cannot be changed.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup>
                <TextField control={control} name="name" label="Full name" autoComplete="name" maxLength={60} rules={{ validate: (v) => v.trim().length >= 2 || 'Enter your full name' }} />
                <TextField
                  control={control} name="phone" label="Mobile number" type="tel" autoComplete="tel" placeholder="01XXXXXXXXX"
                  description="Bangladeshi mobile number, optional."
                  rules={{ validate: (v) => !v.trim() || BD_PHONE.test(v.replace(/[\s-]/g, '')) || 'Enter a valid number like 01712345678' }}
                />
                <div><Button type="submit" disabled={isSubmitting || !isDirty}>{isSubmitting && <Loader2 className="animate-spin" />} Save changes</Button></div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        <Card className="h-fit">
          <CardContent className="space-y-3 text-sm">
            <div><p className="text-muted-foreground">Email</p><p className="font-medium">{data.email}</p></div>
            <div><p className="text-muted-foreground">Account type</p><StatusBadge status={data.role} /> <span className="sr-only">{ROLE_LABEL[data.role]}</span></div>
            <div><p className="text-muted-foreground">Member since</p><p className="font-medium">{formatDate(data.createdAt)}</p></div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
