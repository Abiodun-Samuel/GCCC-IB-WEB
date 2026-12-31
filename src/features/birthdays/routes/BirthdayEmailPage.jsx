import { zodResolver } from '@hookform/resolvers/zod';
import { Cake, CalendarX } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { useToast } from '@/components/ui/Toast/Toast';
import {
  EMAIL_FIELDS,
  EmailFormSkeleton,
  MessagePreview,
  MessagePreviewSkeleton,
  SUBJECT_MAX,
  TemplatePicker,
  emailSchema,
  useEditorImages,
} from '@/features/messages';
import { personPath, usePerson } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { errorMessage } from '@/lib/api/errorMessage';
import { firstNameOf, formatChurchDate, formatChurchDay, formatDateIn } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useBirthdayMessage, useDeleteBirthdayMessage, useSaveBirthdayMessage } from '../api/useBirthdays';
import { BIRTHDAY_PLACEHOLDERS, BIRTHDAY_SUBJECT_HINT, birthdayValues } from '../utils/birthdays';

const LAYOUT = 'grid items-start gap-6 xl:grid-cols-5';
const FORM = 'min-w-0 xl:col-span-3';
const PREVIEW = 'min-w-0 xl:col-span-2';
const BLANK = { subject: '', body_html: '<p></p>' };
const LIST = '/dashboard/birthdays';
// Where the page may lead back to: the Birthdays list with its filters, or a person's page.
const BACK_TO = /^\/dashboard\/(birthdays(\?[\w=&-]*)?|(first-timers|members)\/[0-9A-Za-z]+)$/;

/**
 * The email's subject and words beside how they'll get it, saved for their
 * next birthday; one waiting can be taken back, so the general greeting
 * goes again.
 * @param {{ person: object, answer: { data: object | null, meta: { next_birthday: string, send_time: string, greeting_on: boolean } }, onDone: () => void }} props
 */
function BirthdayEmailForm({ person, answer, onDone }) {
  const { me } = useSession();
  const toast = useToast();
  const save = useSaveBirthdayMessage(person.id);
  const remove = useDeleteBirthdayMessage();
  const images = useEditorImages();
  const [formError, setFormError] = useState(null);
  const [asking, setAsking] = useState(false);
  // One that has gone is history: the next starts from the general greeting.
  const saved = answer.data?.state === 'sent' ? null : answer.data;
  const { next_birthday: nextBirthday, send_time: sendTime, greeting_on: greetingOn } = answer.meta;
  const firstName = firstNameOf(person);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: saved ? { subject: saved.subject, body_html: saved.body_html } : BLANK,
  });
  const [subject, bodyHtml] = useWatch({ control, name: ['subject', 'body_html'] });
  const values = birthdayValues(me.church, person);

  const pickTemplate = (template) => {
    setValue('subject', template.subject, { shouldValidate: Boolean(errors.subject) });
    setValue('body_html', template.body_html, { shouldValidate: Boolean(errors.body_html) });
  };

  const submit = async (form) => {
    setFormError(null);
    try {
      await save.mutateAsync(form);
    } catch (error) {
      if (!applyServerErrors(error, setError, EMAIL_FIELDS)) setFormError(error);
      return;
    }
    toast.success(`Saved. ${firstName} gets it on ${formatChurchDay(nextBirthday)} at ${sendTime}.`);
    onDone();
  };

  const takeBack = async () => {
    try {
      await remove.mutateAsync(person.id);
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success(greetingOn ? `${firstName} gets the general email.` : `${firstName}’s personal email deleted.`);
    onDone();
  };

  return (
    <>
      <Card className={FORM}>
        <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-5">
          <FormError error={formError} />
          {saved?.written_by && (
            <p className="text-caption text-ink-muted">
              Last changed by {saved.written_by.name}, {formatDateIn(saved.updated_at, me.church.timezone)}.
            </p>
          )}
          {saved?.state === 'not_sent' && (
            <p className="text-ui text-ink-muted">This wasn’t sent on their last birthday. Save it to send it on the next.</p>
          )}
          {/* Nothing written yet: it starts from the general greeting. */}
          <TemplatePicker startKind={saved ? null : 'birthday_greeting'} onPick={pickTemplate} />
          <TextField label="Subject" hint={BIRTHDAY_SUBJECT_HINT} error={errors.subject?.message} maxLength={SUBJECT_MAX} registration={register('subject')} />
          <Controller
            name="body_html"
            control={control}
            render={({ field, fieldState }) => (
              <RichTextEditor label="Message" value={field.value} onChange={field.onChange} insertables={BIRTHDAY_PLACEHOLDERS} images={images} error={fieldState.error?.message} />
            )}
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            {saved && (
              <Button variant="ghost" className="sm:mr-auto" onClick={() => setAsking(true)}>
                Use the general email
              </Button>
            )}
            <Button variant="secondary" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Save
            </Button>
          </div>
        </form>
      </Card>
      <MessagePreview firstName={values.first_name} values={values} subject={subject} bodyHtml={bodyHtml} className={PREVIEW} />
      <ConfirmDialog
        title={`Use the general email for ${firstName}?`}
        message={
          greetingOn
            ? 'Their personal email is deleted, and the general birthday greeting goes instead.'
            : 'Their personal email is deleted. The general greeting is off, so no birthday email goes.'
        }
        confirmLabel="Use the general email"
        isOpen={asking}
        onOpenChange={setAsking}
        onConfirm={takeBack}
      />
    </>
  );
}

/**
 * A person's own birthday email (phase Q item 3; whoever may email them):
 * written here, it goes on their next birthday at the birthday emails' hour
 * in place of the general greeting, even when that is off. Opened from the
 * Birthdays list or their page, and leads back there.
 */
export function BirthdayEmailPage() {
  const { personId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const person = usePerson(personId);
  const answer = useBirthdayMessage(personId);
  const from = typeof state?.from === 'string' && BACK_TO.test(state.from) ? state.from : LIST;
  const back = { to: from, label: from.startsWith(LIST) ? 'Birthdays' : (person.data?.name ?? 'Their page') };
  const meta = answer.data?.meta;

  const description = () => {
    if (!person.data || !meta?.next_birthday) return undefined;
    const when = `For ${person.data.name} on their birthday, ${formatChurchDate(meta.next_birthday)} at ${meta.send_time}`;
    return meta.greeting_on
      ? `${when}, in place of the general greeting.`
      : `${when}. The general greeting is off, so it’s the only birthday email they get.`;
  };

  const content = () => {
    if (couldNotLoad(person) || couldNotLoad(answer)) {
      return <ErrorState error={person.error ?? answer.error} onRetry={() => (person.refetch(), answer.refetch())} />;
    }
    if (person.isPending || answer.isPending) {
      return (
        <div className={LAYOUT}>
          {/* The template, then the subject with its hint. */}
          <EmailFormSkeleton fields={[{}, { hint: true }]} className={FORM} />
          <MessagePreviewSkeleton className={PREVIEW} />
        </div>
      );
    }
    if (!meta.next_birthday) {
      return (
        <EmptyState
          icon={CalendarX}
          title="No birthday on their page"
          description={`Add ${firstNameOf(person.data)}’s birthday on their page, then write their email.`}
          action={
            <Link to={personPath(person.data)} variant="button">
              Open {firstNameOf(person.data)}’s page
            </Link>
          }
        />
      );
    }
    return (
      <div className={LAYOUT}>
        <BirthdayEmailForm person={person.data} answer={answer.data} onDone={() => navigate(from)} />
      </div>
    );
  };

  return (
    <>
      <PageHeader title="Personal birthday email" icon={Cake} back={back} description={description()} />
      {content()}
    </>
  );
}
