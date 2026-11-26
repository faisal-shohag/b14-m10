'use client';

import { Controller, type Control, type FieldPath, type FieldValues, type RegisterOptions } from 'react-hook-form';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

/**
 * Thin react-hook-form + shadcn <Field> wrappers (validation via `rules`, no schema library): every form in the app uses these,
 * so labels, descriptions, error text and aria-invalid are wired the same way everywhere.
 */
interface Base<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  description?: string;
  disabled?: boolean;
  /** react-hook-form validation rules (required, minLength, pattern, validate...). */
  rules?: Omit<RegisterOptions<T, FieldPath<T>>, 'disabled' | 'valueAsNumber' | 'valueAsDate' | 'setValueAs'>;
}

export function TextField<T extends FieldValues>({
  control, name, label, description, disabled, rules, type = 'text', placeholder, autoComplete, maxLength,
}: Base<T> & { type?: string; placeholder?: string; autoComplete?: string; maxLength?: number }) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Input
            {...field}
            value={field.value ?? ''}
            id={name} type={type} placeholder={placeholder} autoComplete={autoComplete} maxLength={maxLength}
            disabled={disabled} aria-invalid={fieldState.invalid}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function NumberField<T extends FieldValues>({
  control, name, label, description, disabled, rules, min, max, step, placeholder,
}: Base<T> & { min?: number; max?: number; step?: number; placeholder?: string }) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Input
            id={name} type="number" inputMode="decimal" min={min} max={max} step={step} placeholder={placeholder}
            disabled={disabled} aria-invalid={fieldState.invalid}
            name={field.name} ref={field.ref} onBlur={field.onBlur}
            value={field.value ?? ''}
            onChange={(e) => field.onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function TextareaField<T extends FieldValues>({
  control, name, label, description, disabled, rules, rows = 4, placeholder, maxLength,
}: Base<T> & { rows?: number; placeholder?: string; maxLength?: number }) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Textarea
            {...field}
            value={field.value ?? ''}
            id={name} rows={rows} placeholder={placeholder} maxLength={maxLength}
            disabled={disabled} aria-invalid={fieldState.invalid}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export interface Option { value: string; label: string }

export function SelectField<T extends FieldValues>({
  control, name, label, description, disabled, rules, options, placeholder = 'Select…',
}: Base<T> & { options: Option[]; placeholder?: string }) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Select items={options} value={field.value ?? null} onValueChange={(v) => field.onChange(v)} disabled={disabled}>
            <SelectTrigger id={name} className="w-full" aria-invalid={fieldState.invalid} onBlur={field.onBlur}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function CheckboxField<T extends FieldValues>({ control, name, label, description, disabled, rules }: Omit<Base<T>, "label"> & { label: React.ReactNode }) {
  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => (
        <Field orientation="horizontal" data-invalid={fieldState.invalid}>
          <Checkbox id={name} checked={!!field.value} onCheckedChange={(c) => field.onChange(c)} disabled={disabled} aria-invalid={fieldState.invalid} />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor={name} className="font-normal leading-snug">{label}</FieldLabel>
            {description && <FieldDescription>{description}</FieldDescription>}
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </div>
        </Field>
      )}
    />
  );
}
