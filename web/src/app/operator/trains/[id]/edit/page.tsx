'use client';

import { use } from 'react';
import type { Train } from '@/types';
import { useApi } from '@/hooks/use-api';
import { PageHeader } from '@/components/page-header';
import { ErrorNotice, PageSkeleton } from '@/components/page-skeleton';
import { TrainForm } from '../../../train-form';

export default function EditTrainPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, loading } = useApi<Train>(`/trains/${id}`);
  if (loading) return <PageSkeleton rows={2} />;
  if (error || !data) return <ErrorNotice message={error || 'Train not found'} />;
  return (
    <>
      <PageHeader title={`Edit ${data.name}`} description={`Train #${data.number}`} />
      <TrainForm train={data} />
    </>
  );
}
