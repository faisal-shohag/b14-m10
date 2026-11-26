import { RoleLayout } from '@/lib/role-layout';

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayout allow={['passenger', 'operator', 'admin']}>{children}</RoleLayout>;
}
