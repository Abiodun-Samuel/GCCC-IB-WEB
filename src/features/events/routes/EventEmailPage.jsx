import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Users } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { useToast } from '@/components/ui/Toast/Toast';
import {
  EMAIL_FIELDS,
  EmailFormSkeleton,
  MessagePreview,
  MessagePreviewSkeleton,
  SUBJECT_HINT,
  SUBJECT_MAX,
  TemplatePicker,
  WITHOUT_SIGN_IN,
  emailSchema,
  previewValues,
  signInNote,
  useEditorImages,
} from '@/features/messages';
import { couldNotLoad } from '@/lib/api/queries';
import { applyServerErrors } from '@/lib/forms/forms';
import { useEmailRegistered, useEvent, useEventEmails } from '../api/useEvents';
import { SentEventEmails, SentEventEmailsSkeleton, addresses } from '../components/SentEventEmails';

const LAYOUT = 'grid items-start gap-6 xl:grid-cols-5';
const FORM = 'min-w-0 xl:col-span-3';
const PREVIEW = 'min-w-0 xl:col-span-2';
const BLANK = { subject: '', body_html: '<p></p>' };

/**
 * The email's subject and words, shown as the writer would get it, and a
 * check of how many it goes to before it's sent.
 * @param {{ eventId: string, goesTo: number, onCancel: () => void }} props
 */
function EmailForm({ eventId, goesTo, onCancel }) {
  const { me } = useSession();
  const toast = useToast();
  const send = useEmailRegistered(eventId);
  const images = useEditorImages();
  const [formError, setFormError] = useState(null);
  const [checking, setChecking] = useState(null);
  // A new key empties the template picker along with the form once it's sent.
  const [sentCount, setSentCount] = useState(0);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(emailSchema), defaultValues: BLANK });
  const [subject, bodyHtml] = useWatch({ control, name: ['subject', 'body_html'] });
  const values = previewValues({ church: me.church, sender: me.account, recipient: { name: me.account.name, first_name: me.account.first_name, has_account: true } });

  const pickTemplate = (template) => {
    setValue('subject', template.subject, { shouldValidate: Boolean(errors.subject) });
    setValue('body_html', template.body_html, { shouldValidate: Boolean(errors.body_html) });
  };

  const confirm = async () => {
    try {
      const sent = await send.mutateAsync(checking);
      toast.success(`On its way to ${addresses(sent.recipients)}.`);
      reset(BLANK);
      setSentCount((count) => count + 1);
    } catch (error) {
      // The check closes, and what's wrong shows on the form, with what was written kept.
      if (!applyServerErrors(error, setError, EMAIL_FIELDS)) setFormError(error);
    }
  };

  return (
    <>
      <Card className={FORM}>
        <form
          noValidate
          onSubmit={handleSubmit((form) => {
            setFormError(null);
            setChecking(form);
          })}
          className="flex flex-col gap-5"
        >
          <FormError error={formError} />
          <TemplatePicker key={sentCount} onPick={pickTemplate} />
          <TextField label="Subject" hint={SUBJECT_HINT} error={errors.subject?.message} maxLength={SUBJECT_MAX} registration={register('subject')} />
          <Controller
            name="body_html"
            control={control}
            render={({ field, fieldState }) => (
              <RichTextEditor label="Message" value={field.value} onChange={field.onChange} insertables={WITHOUT_SIGN_IN} images={images} error={fieldState.error?.message} />
            )}
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">Send</Button>
          </div>
        </form>
      </Card>
      <MessagePreview firstName={values.first_name} values={values} subject={subject} bodyHtml={bodyHtml} note={signInNote(bodyHtml)} className={PREVIEW} />
      <ConfirmDialog
        title={`Send to ${addresses(goesTo)}?`}
        message="Each gets their own copy, now. An email can’t be taken back once it’s sent."
        confirmLabel="Send"
        isOpen={checking !== null}
        onOpenChange={(isOpen) => !isOpen && setChecking(null)}
        onConfirm={confirm}
      />
    </>
  );
}

/**
 * Email everyone registered for an event (phase P; admins and super
 * admins): one copy an address, checked before it goes, over the emails
 * already sent.
 */
export function EventEmailPage() {
  const { id } = useParams();
  const { me } = useSession();
  const navigate = useNavigate();
  const event = useEvent(id);
  const [page, setPage] = useState(1);
  const emails = useEventEmails(id, { page });
  const registrations = `/dashboard/events/${id}/registrations`;
  const goesTo = emails.data?.meta.would_go_to ?? 0;

  const content = () => {
    if (couldNotLoad(event) || couldNotLoad(emails)) {
      return <ErrorState error={event.error ?? emails.error} onRetry={() => (event.refetch(), emails.refetch())} />;
    }
    if (event.isPending || emails.isPending) {
      return (
        <div className={LAYOUT}>
          {/* The template, then the subject with its hint. */}
          <EmailFormSkeleton fields={[{}, { hint: true }]} className={FORM} />
          <MessagePreviewSkeleton className={PREVIEW} />
          <SentEventEmailsSkeleton className={FORM} />
        </div>
      );
    }
    return (
      <div className={LAYOUT}>
        {goesTo === 0 ? (
          <div className="min-w-0 xl:col-span-5">
            <EmptyState
              icon={Users}
              title="Nobody to email yet"
              description="Only people who registered with an email address can be emailed, and not those who stopped the church’s emails or declined follow-up."
            />
          </div>
        ) : (
          <EmailForm eventId={id} goesTo={goesTo} onCancel={() => navigate(registrations)} />
        )}
        <SentEventEmails emails={emails.data.data} meta={emails.data.meta} timeZone={me.church.timezone} onPageChange={setPage} className={FORM} />
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Email everyone registered"
        icon={Mail}
        back={{ to: registrations, label: 'Registrations' }}
        description={
          event.data && emails.data
            ? goesTo === 0
              ? event.data.title
              : `${event.data.title}: one email to each of the ${addresses(goesTo)} registered, signed by you.`
            : undefined
        }
      />
      {content()}
    </>
  );
}
