'use client';

import { useRouter } from 'next/navigation';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Info, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Station, Train } from '@/types';
import { callApi, useApi } from '@/hooks/use-api';
import { CLASS_LABEL } from '@/lib/format';
import { NumberField, SelectField, TextField } from '@/components/form-fields';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Values {
  name: string;
  number: string;
  fromStationId: string;
  toStationId: string;
  departTime: string;
  arriveTime: string;
  classes: { name: string; fare: number | undefined; totalSeats: number | undefined }[];
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const CLASS_OPTIONS = Object.entries(CLASS_LABEL).map(([value, label]) => ({ value, label: `${label} (${value})` }));

/** Create and edit share this form. Editing as an operator sends the train back for approval. */
export function TrainForm({ train }: { train?: Train }) {
  const router = useRouter();
  const { data: stations } = useApi<Station[]>('/stations');
  const stationOptions = (stations ?? []).map((s) => ({ value: s._id, label: `${s.city} · ${s.name} (${s.code})` }));

  const { control, handleSubmit, formState: { isSubmitting } } = useForm<Values>({
    defaultValues: train
      ? { ...train, fromStationId: train.fromStationId._id, toStationId: train.toStationId._id, classes: train.classes }
      : { name: '', number: '', fromStationId: '', toStationId: '', departTime: '', arriveTime: '', classes: [{ name: 'S_CHAIR', fare: undefined, totalSeats: undefined }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'classes' });
  const classes = useWatch({ control, name: 'classes' });

  async function onSubmit(v: Values) {
    try {
      const body = { ...v, name: v.name.trim(), number: v.number.trim() };
      if (train) await callApi(`/trains/${train._id}`, { method: 'PATCH', body });
      else await callApi('/trains', { method: 'POST', body });
      toast.success(train ? 'Train updated' : 'Train submitted for admin approval');
      router.push('/operator/trains');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save train');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {train?.status === 'published' && (
        <Alert>
          <Info />
          <AlertDescription>Saving changes sends this train back for admin approval. Trips already generated keep their current fares and seats.</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Train details</CardTitle>
          <CardDescription>Direct route: the train runs from one station to another at the same time every day (Bangladesh time).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <TextField control={control} name="name" label="Train name" placeholder="Subarna Express" maxLength={80} rules={{ validate: (v) => String(v ?? '').trim().length >= 2 || 'Enter the train name' }} />
          <TextField control={control} name="number" label="Train number" placeholder="701" maxLength={12} rules={{ validate: (v) => String(v ?? '').trim().length >= 1 || 'Enter the train number' }} />
          <SelectField control={control} name="fromStationId" label="From station" options={stationOptions} rules={{ required: 'Choose a station' }} />
          <SelectField
            control={control} name="toStationId" label="To station" options={stationOptions}
            rules={{ required: 'Choose a station', validate: (v, all) => v !== all.fromStationId || 'Must differ from the departure station' }}
          />
          <TextField control={control} name="departTime" label="Departure time" type="time" rules={{ required: 'Required', pattern: { value: HHMM, message: 'Use HH:mm' } }} />
          <TextField
            control={control} name="arriveTime" label="Arrival time" type="time" description="Earlier than departure means it arrives the next day."
            rules={{ required: 'Required', pattern: { value: HHMM, message: 'Use HH:mm' }, validate: (v, all) => v !== all.departTime || 'Must differ from departure' }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Classes and fares</CardTitle>
          <CardDescription>Seats are counted per class. Fares are in BDT per seat.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {fields.map((f, i) => (
            <div key={f.id} className="grid items-start gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_9rem_9rem_auto]">
              <SelectField
                control={control} name={`classes.${i}.name`} label="Class" options={CLASS_OPTIONS}
                rules={{ required: 'Choose a class', validate: (v) => classes.filter((c) => c.name === v).length === 1 || 'Each class only once' }}
              />
              <NumberField control={control} name={`classes.${i}.fare`} label="Fare (৳)" min={1} rules={{ required: 'Required', min: { value: 1, message: 'At least 1' }, max: { value: 100000, message: 'Too high' } }} />
              <NumberField control={control} name={`classes.${i}.totalSeats`} label="Seats" min={1} rules={{ required: 'Required', min: { value: 1, message: 'At least 1' }, max: { value: 1000, message: 'Max 1000' } }} />
              <Button type="button" variant="ghost" size="icon" className="mt-6" aria-label={`Remove class ${i + 1}`} disabled={fields.length === 1} onClick={() => remove(i)}>
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            type="button" variant="outline" disabled={fields.length >= 6}
            onClick={() => append({ name: Object.keys(CLASS_LABEL).find((k) => !classes.some((c) => c.name === k)) ?? '', fare: undefined, totalSeats: undefined })}
          >
            <Plus /> Add class
          </Button>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />} {train ? 'Save changes' : 'Submit for approval'}</Button>
      </div>
    </form>
  );
}
