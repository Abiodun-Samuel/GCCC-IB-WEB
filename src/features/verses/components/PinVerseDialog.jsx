import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { DateField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { todayIn } from '@/lib/format/format';
import { usePinVerse } from '../api/useVerses';

const schema = z.object({ date: z.string({ error: 'Choose the day.' }).min(1, 'Choose the day.') });

/**
 * Chooses a verse for a day from today on (phase M), in place of whichever
 * verse that day would have had, or had chosen before. Mount it only while it's open.
 * @param {{ verse: { id: string, reference: string }, timeZone: string, onClose: () => void }} props
 */
export function PinVerseDialog({ verse, timeZone, onClose }) {
  const toast = useToast();
  const pin = usePinVerse();
  const [formError, setFormError] = useState(null);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { date: null } });

  const onSubmit = ({ date }) => {
    setFormError(null);
    pin.mutate(
      { date, verseId: verse.id },
      {
        onSuccess: () => {
          toast.success('Verse chosen');
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, form.setError, ['date'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Choose ${verse.reference} for a day`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <p className="text-ui text-ink-muted">Everyone sees it on that day, on the homepage and on their Home.</p>
        <DateField control={form.control} name="date" label="Day" minValue={todayIn(timeZone)} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={pin.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={pin.isPending}>
            Choose verse
          </Button>
        </div>
      </form>
    </Modal>
  );
}
