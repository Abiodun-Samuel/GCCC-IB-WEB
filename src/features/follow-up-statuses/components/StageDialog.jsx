import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { RadioField } from '@/components/ui/FormControls/RadioField';
import { TextAreaField, TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSaveStage } from '../api/useStatusSettings';
import { COLOUR_WORDS } from '../utils/looks';

// The API's limits (UpdateJourneyStageRequest).
const LABEL_MAX = 40;
const DESCRIPTION_MAX = 200;
const FIELDS = ['label', 'description', 'colour'];
const COLOURS = Object.keys(COLOUR_WORDS);
const COLOUR_OPTIONS = COLOURS.map((value) => ({ value, label: COLOUR_WORDS[value] }));

const schema = z.object({
  label: z.string().trim().min(1, 'Give the stage a name.').max(LABEL_MAX, `Use ${LABEL_MAX} characters or fewer.`),
  description: z.string().trim().max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer.`),
  colour: z.enum(COLOURS, 'Choose a colour.'),
});

/**
 * Renames, describes and recolours one of the journey's stages (phase M),
 * with the badge as it will look. The stage keeps its place in the journey.
 * Mount it only while it's open.
 * @param {{ stage: { key: string, label: string, description: string | null, colour: string }, onClose: () => void }} props
 */
export function StageDialog({ stage, onClose }) {
  const toast = useToast();
  const save = useSaveStage();
  const [formError, setFormError] = useState(null);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { label: stage.label, description: stage.description ?? '', colour: stage.colour },
  });
  const { register, control, formState } = form;
  const [label, colour] = useWatch({ control, name: ['label', 'colour'] });

  const onSubmit = ({ label: name, description, colour: tone }) => {
    setFormError(null);
    save.mutate(
      { key: stage.key, body: { label: name, description: description || null, colour: tone } },
      {
        onSuccess: () => {
          toast.success('Stage saved');
          onClose();
        },
        onError: (error) => {
          if (!applyServerErrors(error, form.setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title={`Edit ${stage.label}`} isOpen onOpenChange={(open) => !open && onClose()}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <TextField label="Name" maxLength={LABEL_MAX} error={formState.errors.label?.message} registration={register('label')} />
        <TextAreaField
          label="What it means"
          optional
          rows={3}
          maxLength={DESCRIPTION_MAX}
          hint="For the admins and leaders reading this page."
          error={formState.errors.description?.message}
          registration={register('description')}
        />
        <RadioField control={control} name="colour" label="Colour" options={COLOUR_OPTIONS} />
        <p className="flex flex-wrap items-center gap-2 text-ui text-ink-muted">
          Looks like
          <Badge tone={COLOUR_WORDS[colour] ? colour : 'neutral'}>{label.trim() || stage.label}</Badge>
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
