import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Container } from '@/components/container';

/** Shared shell for policy pages. The text of each page is a starting draft, see the notice below. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-3xl">
      <Alert className="mb-6 border-amber-400/60 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertTriangle />
        <AlertDescription>Draft for review. Replace the bracketed placeholders with your real company details and have a lawyer check this page before you go live.</AlertDescription>
      </Alert>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mb-8 mt-1 text-sm text-muted-foreground">Last updated {updated}</p>
      <div className="space-y-4 leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:marker:text-primary [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6">
        {children}
      </div>
    </Container>
  );
}
