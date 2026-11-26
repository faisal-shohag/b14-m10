import { RoleLayout } from '@/lib/role-layout';

export default function OperatorLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayout allow={['operator', 'admin']}>{children}</RoleLayout>;
}
