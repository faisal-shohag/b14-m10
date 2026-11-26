'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { ROLE_HOME } from '@/lib/nav';
import { EMAIL, safeNext } from '@/lib/validators';
import type { Role } from '@/types';
import { AuthCard } from '@/components/auth-card';
import { TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';

interface Values { email: string; password: string }

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const { control, handleSubmit, formState: { isSubmitting } } = useForm<Values>({ defaultValues: { email: '', password: '' } });

  async function onSubmit(values: Values) {
    const { data, error } = await authClient.signIn.email(values);
    if (error) return void toast.error(error.message ?? 'Could not log in');
    toast.success('Welcome back');
    const role = ((data?.user as { role?: string } | undefined)?.role ?? 'passenger') as Role;
    router.push(next ?? (role === 'passenger' ? '/' : ROLE_HOME[role]));
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <TextField control={control} name="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" rules={{ required: 'Enter your email', pattern: { value: EMAIL, message: 'Enter a valid email address' } }} />
        <TextField control={control} name="password" label="Password" type="password" autoComplete="current-password" rules={{ required: 'Enter your password' }} />
        <Button type="submit" size="lg" className="h-11 w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />} Log in
        </Button>
      </FieldGroup>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back"
      description="Log in to book tickets and see your trips."
      footer={<>New to RailBondhu?&nbsp;<Link href="/register" className="font-medium text-primary hover:underline">Create an account</Link></>}
    >
      <Suspense fallback={null}><LoginForm /></Suspense>
    </AuthCard>
  );
}
