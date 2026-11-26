import { api } from '@/lib/api';
import type { Station } from '@/types';
import { SearchResults } from './search-results';

export const metadata = { title: 'Search trains' };
export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const stations = await api<Station[]>('/stations').then((r) => r.data).catch(() => [] as Station[]);
  return <SearchResults stations={stations} query={q} />;
}
