import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { TextAreaField, TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSaveVerse } from '../api/useVerses';

// The API's limits (SaveVerseRequest).
const REFERENCE_MAX = 60;
const TEXT_MAX = 1000;
const TRANSLATION_MAX = 20;
const FIELDS = ['reference', 'text', 'translation'];

const schema = z.object({
  reference: z.string().trim().min(1, 'Say where the verse is from, such as Psalm 23:1.').max(REFERENCE_MAX),
  text: z.string().trim().min(1, 'Type the verse’s words.').max(TEXT_MAX),
  translation: z.string().trim().min(1, 'Say which Bible it’s from, such as KJV.').max(TRANSLATION_MAX),
});

/**
 * Adds one of the church's own verses, or changes one (phase M). Built-in
 * verses are never edited here: their words are the King James text as
 * checked. Mount it only while it's open.
 * @param {{ verse?: { id: string, reference: string, text: string, translation: string }, onClose: () => void }} props
 */
export function VerseDialog({ verse, onClose }) {
  const toast = useToast();
  const save = useSaveVerse();
  const [formError, setFormError] = useState(null);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: verse ? { reference: verse.reference, text: verse.text, translation: verse.translation } : { reference: '', text: '', translation: 'KJV' },
  });
  const { register, formState } = form;

  const onSubmit = (values) => {
    setFormError(null);
    save.mutate(
      { id: verse?.id, body: values },
      {
        onSuccess: () => {
          toast.success(verse ? 'Verse saved' : 'Verse added');
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, form.setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={verse ? `Edit ${verse.reference}` : 'Add a verse'} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <TextField label="Reference" placeholder="Psalm 23:1" maxLength={REFERENCE_MAX} error={formState.errors.reference?.message} registration={register('reference')} />
          <TextField label="Translation" maxLength={TRANSLATION_MAX} error={formState.errors.translation?.message} registration={register('translation')} />
        </div>
        <TextAreaField label="Words" rows={4} maxLength={TEXT_MAX} error={formState.errors.text?.message} registration={register('text')} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {verse ? 'Save' : 'Add verse'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
