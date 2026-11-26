'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { BD_PHONE, EMAIL, safeNext } from '@/lib/validators';
import { AuthCard } from '@/components/auth-card';
import { CheckboxField, TextField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';

interface Values { name: string; email: string; phone: string; password: string; agree: boolean }

function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const { control, handleSubmit, formState: { isSubmitting } } = useForm<Values>({
    defaultValues: { name: '', email: '', phone: '', password: '', agree: false },
  });

  async function onSubmit({ agree: _agree, phone, ...values }: Values) {
    void _agree;
    // No role here: every signup is a passenger. Operators are promoted by an admin.
    const { error } = await authClient.signUp.email({ ...values, name: values.name.trim(), ...(phone.trim() && { phone: phone.replace(/[\s-]/g, '') }) });
    if (error) return void toast.error(error.message ?? 'Could not create your account');
    toast.success('Account created. Welcome aboard!');
    router.push(next ?? '/');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <TextField control={control} name="name" label="Full name" autoComplete="name" maxLength={60} rules={{ validate: (v) => String(v ?? '').trim().length >= 2 || 'Enter your full name' }} />
        <TextField control={control} name="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" rules={{ required: 'Enter your email', pattern: { value: EMAIL, message: 'Enter a valid email address' } }} />
        <TextField
          control={control} name="phone" label="Mobile number (optional)" type="tel" autoComplete="tel" placeholder="01XXXXXXXXX"
          rules={{ validate: (v) => !String(v).trim() || BD_PHONE.test(String(v).replace(/[\s-]/g, '')) || 'Enter a valid number like 01712345678' }}
        />
        <TextField control={control} name="password" label="Password" type="password" autoComplete="new-password" description="At least 8 characters." rules={{ required: 'Choose a password', minLength: { value: 8, message: 'Use at least 8 characters' } }} />
        <CheckboxField
          control={control}
          name="agree"
          rules={{ validate: (v) => v === true || 'You need to accept the terms to continue' }}
          label={<>I agree to the <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</>}
        />
        <Button type="submit" size="lg" className="h-11 w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />} Create account
        </Button>
      </FieldGroup>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create your account"
      description="Book train tickets across Bangladesh in minutes."
      footer={<>Already have an account?&nbsp;<Link href="/login" className="font-medium text-primary hover:underline">Log in</Link></>}
    >
      <Suspense fallback={null}><RegisterForm /></Suspense>
    </AuthCard>
  );
}
