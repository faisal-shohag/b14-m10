import Link from 'next/link';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';

type Props = Omit<ComponentProps<typeof Button>, 'render' | 'nativeButton'> & {
  href: string;
  prefetch?: boolean;
  target?: string;
  rel?: string;
};

/** A shadcn Button that renders a Next.js Link (Base UI uses `render`, not `asChild`). */
export function ButtonLink({ href, prefetch, target, rel, children, ...props }: Props) {
  return (
    <Button render={<Link href={href} prefetch={prefetch} target={target} rel={rel} />} nativeButton={false} {...props}>
      {children}
    </Button>
  );
}
