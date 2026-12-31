import { zodResolver } from '@hookform/resolvers/zod';
import { Eye } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { TextAreaField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Panel } from '@/components/ui/Panel/Panel';
import { RecipientChips } from '@/components/ui/RecipientChips/RecipientChips';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useCreateMessage } from '../api/useMessages';
import { BY_HAND_FIELDS, WORDS_MAX, byHandSchema } from '../utils/messageSchema';
import { SUBJECT_PLACEHOLDERS, fillText, previewValues } from '../utils/placeholders';
import { TemplatePicker } from './TemplatePicker';

const PLACEHOLDER_HINT = `You can use ${SUBJECT_PLACEHOLDERS.map((placeholder) => placeholder.value).join(', ')}: each person’s own words go on the checklist.`;

/**
 * A message to send by WhatsApp from the writer's own phone (round
 * C2, spec 18.8): start from a template's words or write them, see them as
 * the first person will, then make the checklist of who to send them to.
 * Nothing goes until each one is sent from the message's page. `choice` is
 * the page's "Send by" control, drawn at the top of the form. A birthday
 * message starts from the template of kind `startKind`, when given.
 * @param {{ recipients: { id: string, name: string, first_name?: string | null }[], onRemove: (id: string) => void, purpose: 'birthday' | null, startKind: string | null, choice: React.ReactNode }} props
 */
export function ByHandComposer({ recipients, onRemove, purpose, startKind, choice }) {
  const { me } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const createMessage = useCreateMessage();
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(byHandSchema), defaultValues: { words: '' } });
  const words = useWatch({ control, name: 'words' });
  const values = previewValues({ church: me.church, sender: me.account, recipient: recipients[0] });

  const pickTemplate = (template) =>
    setValue('words', template.text, { shouldValidate: Boolean(errors.words) });

  const onSubmit = (form) => {
    setFormError(null);
    const body = {
      channel: 'whatsapp',
      words: form.words.trim(),
      person_ids: recipients.map((person) => person.id),
      ...(purpose ? { purpose } : {}),
    };
    createMessage.mutate(body, {
      onSuccess: (message) => {
        toast.success('Checklist made. Send each one from here.');
        // Replaced, so Back doesn't return to a form that would make it again.
        navigate(`/dashboard/messages/${message.id}`, { replace: true });
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, BY_HAND_FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid items-start gap-6 xl:grid-cols-5">
      <Card className="flex min-w-0 flex-col gap-5 xl:col-span-3">
        <FormError error={formError} />
        {choice}
        {/* Whether they have an email doesn't matter here. */}
        <RecipientChips recipients={recipients.map(({ id, name }) => ({ id, name }))} onRemove={onRemove} />
        <TemplatePicker startKind={startKind} onPick={pickTemplate} />
        <TextAreaField
          label="Message"
          hint={PLACEHOLDER_HINT}
          error={errors.words?.message}
          rows={8}
          maxLength={WORDS_MAX}
          registration={register('words')}
        />
        <p className="text-caption text-ink-muted">
          You send each one from your phone, by WhatsApp, and tick it off. It’s in your Today until they’re all done.
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => navigate(-1)} disabled={createMessage.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={createMessage.isPending}>
            Make the checklist
          </Button>
        </div>
      </Card>
      <Panel
        icon={Eye}
        title={`Preview for ${values.first_name}`}
        className="xl:sticky xl:top-6 xl:col-span-2"
      >
        {words.trim() ? (
          <p className="text-ui whitespace-pre-wrap text-ink wrap-break-word">
            {fillText(words.trim(), values)}
          </p>
        ) : (
          <p className="text-ui text-ink-subtle">No words yet</p>
        )}
      </Panel>
    </form>
  );
}
