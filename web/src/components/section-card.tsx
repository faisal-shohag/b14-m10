import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** Card with a title, optional description and a right-aligned action: the repeated dashboard panel. */
export function SectionCard({ title, description, action, className, children }: {
  title: string; description?: string; action?: React.ReactNode; className?: string; children: React.ReactNode;
}) {
  return (
    <Card className={cn('h-full', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
