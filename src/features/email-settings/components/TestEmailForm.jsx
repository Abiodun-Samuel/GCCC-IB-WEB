import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { CheckboxField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { CONTROL_ROW } from '@/components/ui/controlSize';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSendTestEmail } from '../api/useEmailSettings';

/** The API takes up to three (SendTestEmailRequest). */
const MOST = 3;

/** "one@x, two@x" as a list, however they're separated. */
const listOf = (addresses) => addresses.split(/[\s,;]+/).filter(Boolean);

const schema = z.object({
  addresses: z
    .string()
    .refine((value) => listOf(value).length > 0, 'Give an address.')
    .refine((value) => listOf(value).length <= MOST, 'Give up to three addresses.'),
  batch: z.boolean(),
});

/**
 * A test email now (phase S, ADR 0055): to one address, or as one batch to
 * two or three, to see each email shows only its own address.
 * @param {{ batchesPossible: boolean }} props `batchesPossible`: false greys out "As a batch"
 */
export function TestEmailForm({ batchesPossible }) {
  const toast = useToast();
  const send = useSendTestEmail();
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { addresses: '', batch: false } });

  const onSubmit = (form) => {
    setFormError(null);
    send.mutate(
      { addresses: listOf(form.addresses), batch: batchesPossible && form.batch },
      {
        onSuccess: (sent) =>
          toast.success(
            sent.batch
              ? 'Test batch sent. Open each email: its To line must show only its own address.'
              : 'Test email sent.',
          ),
        onError: (error) => {
          if (!applyServerErrors(error, setError, ['addresses'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Card>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormError error={formError} />
        <TextField
          label="Addresses"
          hint="Up to three, separated by commas"
          type="email"
          multiple
          autoComplete="email"
          error={errors.addresses?.message}
          registration={register('addresses')}
        />
        <CheckboxField control={control} name="batch" label="As a batch" isDisabled={!batchesPossible} />
        <div>
          <Button type="submit" loading={send.isPending}>
            Send test email
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** The form while the page loads: the field with its label and hint, the tick box, the button. */
export function TestEmailFormSkeleton() {
  return (
    <Card aria-hidden="true">
      <div className="flex flex-col gap-4">
        <div data-skeleton-row="" className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton control="md" className="w-full" />
          <Skeleton className="h-3 w-48" />
        </div>
        <div data-skeleton-row="" className={`flex items-center gap-3 ${CONTROL_ROW}`}>
          <Skeleton className="size-5" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div data-skeleton-row="">
          <Skeleton control="md" className="w-36" />
        </div>
      </div>
    </Card>
  );
}
