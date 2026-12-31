import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { RecipientChips } from '@/components/ui/RecipientChips/RecipientChips';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { useToast } from '@/components/ui/Toast/Toast';
import { isApiError } from '@/lib/api/errors';
import { addDays, formatChurchDate, formatClock, plural, todayIn } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useCreateMessage } from '../api/useMessages';
import { useEditorImages } from '../hooks/useEditorImages';
import { EMAIL_LIST } from '../hooks/useEmailList';
import { MESSAGE_FIELDS, SUBJECT_MAX, messageSchema } from '../utils/messageSchema';
import { PLACEHOLDERS, WITHOUT_SIGN_IN, groupPreviewValues, placeholdersFor, previewValues, signInNote, subjectHint } from '../utils/placeholders';
import { sendAt } from '../utils/schedule';
import { MessagePreview } from './MessagePreview';
import { SendTimeFields } from './SendTimeFields';
import { TemplatePicker } from './TemplatePicker';

/** Under a list's preview (ADR 0064): what the API calls an address neither the list nor the church has a name for. */
const NO_NAME_NOTE = 'Anyone we have no first name for is called “friend”.';

/** What the dialog asks before an email goes to a group or a list: how many, when, and what can't be undone. */
function confirmWords({ form, people, toGroup }) {
  return form.when === 'later'
    ? {
        title: `Schedule this for ${people}?`,
        message: `“${form.subject}” goes on ${formatChurchDate(form.send_date)} at ${formatClock(form.send_time)}, one email each. You can cancel it on Messages until then.${toGroup ? ' Anyone who joins the group after today won’t get it.' : ''}`,
        confirmLabel: `Schedule for ${people}`,
      }
    : {
        title: `Send this to ${people}?`,
        message: `“${form.subject}” goes now, one email each. Once it starts, it can’t be called back.`,
        confirmLabel: `Send to ${people}`,
      };
}

/**
 * An email to the chosen people, or to a group (phase Q, ADR 0049). `choice`
 * is the page's "Who it goes to" and "Send by", drawn at the top of the form.
 * A group's email fills in each person's first name and sign-in details, as
 * for people chosen (ADR 0055), and its number is confirmed before it goes;
 * so is a list of emails' (ADR 0064).
 * @param {{
 *   recipients: object[],
 *   onRemove: (id: string) => void,
 *   purpose: 'welcome' | 'birthday' | null,
 *   startKind: string | null,
 *   choice?: React.ReactNode,
 *   audience?: ReturnType<typeof import('../hooks/useAudience').useAudience> | null,
 * }} props `audience` only for someone who can email groups
 */
export function MessageComposer({ recipients, onRemove, purpose, startKind, choice = null, audience = null }) {
  const { me } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const createMessage = useCreateMessage();
  const images = useEditorImages();
  const group = audience?.group ?? null;
  const list = audience?.list ?? null;
  const toMany = group !== null || list !== null;
  const [formError, setFormError] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [today] = useState(() => todayIn(me.church.timezone));
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(messageSchema),
    defaultValues: { subject: '', body_html: '<p></p>', when: 'now', send_date: addDays(today, 1), send_time: '09:00' },
  });
  const [subject, bodyHtml, when] = useWatch({ control, name: ['subject', 'body_html', 'when'] });
  // With nobody chosen yet it reads as a group's does, so nothing written goes missing.
  const values =
    toMany || recipients.length === 0
      ? groupPreviewValues({ church: me.church, sender: me.account })
      : previewValues({ church: me.church, sender: me.account, recipient: recipients[0] });
  const allSignIn = !toMany && recipients.length > 0 && recipients.every((person) => person.has_account);
  const reader = toMany ? 'everyone' : recipients.length > 0 ? values.first_name : 'each person';
  const placeholders = purpose === 'welcome' ? placeholdersFor('first_timer_welcome') : list ? WITHOUT_SIGN_IN : PLACEHOLDERS;
  const notes = [
    ...(list && `${subject}${bodyHtml}`.includes('{first_name}') ? [NO_NAME_NOTE] : []),
    signInNote(bodyHtml, allSignIn),
  ].filter(Boolean);

  const pickTemplate = (template) => {
    setValue('subject', template.subject, { shouldValidate: Boolean(errors.subject) });
    setValue('body_html', template.body_html, { shouldValidate: Boolean(errors.body_html) });
  };

  const whoTo = () => {
    if (list) return { audience: EMAIL_LIST, ...list.body };
    if (group) return { audience: group.kind, ...(group.unitId ? { unit_id: group.unitId } : {}) };
    return { person_ids: recipients.map((person) => person.id) };
  };
  const bodyOf = (form) => ({
    subject: form.subject,
    body_html: form.body_html,
    ...whoTo(),
    send_at: form.when === 'later' ? sendAt(form.send_date, form.send_time) : null,
    ...(purpose ? { purpose } : {}),
  });

  const onSent = (message) => {
    toast.success(message.status === 'scheduled' ? 'Message scheduled' : toMany ? 'Message on its way' : 'Message sent');
    // Replaced, so Back doesn't return to a form that would send it again.
    navigate(`/dashboard/messages/${message.id}`, { replace: true });
  };
  const onFailed = (error) => {
    const fields = isApiError(error) ? error.fieldErrors : {};
    if (list?.refused(error)) return;
    if (fields.send_at) setError('send_time', { type: 'server', message: fields.send_at[0] }, { shouldFocus: true });
    else if (audience && (fields.audience || fields.unit_id)) audience.setError({ to: fields.audience?.[0], unit: fields.unit_id?.[0] });
    else if (!applyServerErrors(error, setError, MESSAGE_FIELDS)) setFormError(error);
  };

  const onSubmit = async (form) => {
    setFormError(null);
    if (audience && !audience.check()) return;
    if (list) {
      setConfirming({ form, people: plural(list.count.will_get, 'person', 'people'), toGroup: false });
      return;
    }
    if (!group) {
      createMessage.mutate(bodyOf(form), { onSuccess: onSent, onError: onFailed });
      return;
    }
    // Counted again now, so the number they confirm is the number it goes to.
    const count = await audience.count.refetch();
    if (count.isSuccess && count.data.will_get > 0) setConfirming({ form, people: plural(count.data.will_get, 'person', 'people'), toGroup: true });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit, () => audience?.check())} className="grid items-start gap-6 xl:grid-cols-5">
      <div className="flex min-w-0 flex-col gap-6 xl:col-span-3">
        <Card className="flex flex-col gap-5">
          <FormError error={formError} />
          {choice}
          {!toMany && recipients.length > 0 && <RecipientChips recipients={recipients} onRemove={onRemove} />}
          <TemplatePicker startKind={startKind} onPick={pickTemplate} />
          <TextField label="Subject" hint={subjectHint(placeholders)} error={errors.subject?.message} maxLength={SUBJECT_MAX} registration={register('subject')} />
          <Controller
            name="body_html"
            control={control}
            render={({ field, fieldState }) => (
              <RichTextEditor label="Message" value={field.value} onChange={field.onChange} insertables={placeholders} images={images} error={fieldState.error?.message} />
            )}
          />
        </Card>
        <Card className="flex flex-col gap-5">
          <SendTimeFields control={control} today={today} />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => navigate(-1)} disabled={createMessage.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createMessage.isPending || isSubmitting}>
              {when === 'later' ? 'Schedule' : 'Send now'}
            </Button>
          </div>
        </Card>
      </div>
      <MessagePreview firstName={reader} values={values} subject={subject} bodyHtml={bodyHtml} note={notes.join(' ') || undefined} className="xl:sticky xl:top-6 xl:col-span-2" />
      {confirming && (
        <ConfirmDialog
          {...confirmWords(confirming)}
          // A refusal is shown on the form, so the dialog closes either way.
          onConfirm={() => createMessage.mutateAsync(bodyOf(confirming.form)).then(onSent, onFailed)}
          isOpen
          onOpenChange={(open) => !open && setConfirming(null)}
        />
      )}
    </form>
  );
}
