import { PageHeader } from '@/components/page-header';
import { TrainForm } from '../../train-form';

export const metadata = { title: 'Add train' };

export default function NewTrainPage() {
  return (
    <>
      <PageHeader title="Add a train" description="New trains are reviewed by an admin before passengers can see them." />
      <TrainForm />
    </>
  );
}
