import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { useToast } from '@/components/ui/Toast/Toast';
import {
  MESSAGE_FIELDS,
  MessagePreview,
  SUBJECT_MAX,
  TemplatePicker,
  sendAt,
  signInNote,
  subjectHint,
  useEditorImages,
} from '@/features/messages';
import { useUnits } from '@/features/units';
import { isApiError } from '@/lib/api/errors';
import { addDays, todayIn } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useNewsletterAudience, useNewsletterOverview, useRecountAudience, useSaveNewsletter, useSendNewsletter, useTestNewsletter } from '../api/useNewsletters';
import { checkWords } from '../utils/checkWords';
import { goesTo } from '../utils/labels';
import { newsletterSchema } from '../utils/newsletterSchema';
import { newsletterPath } from '../utils/paths';
import { NEWSLETTER_PLACEHOLDERS, newsletterPreview } from '../utils/placeholders';
import { EDITOR_LAYOUT, EDITOR_FORM, EDITOR_PREVIEW } from '../utils/layout';
import { MailboxStrip } from './MailboxStrip';
import { SendCard } from './SendCard';

const NOBODY = 'Nobody there can get it, so there’s no one to send this to.';

/** What the API said of who it goes to, whichever part of it. */
const audienceError = (error) => Object.entries(isApiError(error) ? error.fieldErrors : {}).find(([field]) => /^audience(\.|$)/.test(field))?.[1]?.[0];

/**
 * Writing a newsletter (ADR 0067), as any email is written here: from a
 * template or not, with pictures, seen as the writer would get it; and who
 * it's for (ADR 0069), subscribers unless they say otherwise. It's a draft
 * until it's sent or scheduled, and what's on the screen is saved before a
 * test or a send, so what goes is what they see.
 * @param {{ newsletter?: object }} props the draft; none for a new one
 */
export function NewsletterEditor({ newsletter }) {
  const { me } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const images = useEditorImages();
  const overview = useNewsletterOverview();
  const units = useUnits();
  const recount = useRecountAudience();
  const save = useSaveNewsletter();
  const test = useTestNewsletter();
  const send = useSendNewsletter();
  // A new one's id once it's saved, so a second save changes it and never makes another.
  const [id, setId] = useState(newsletter?.id);
  const [busy, setBusy] = useState(null);
  const [formError, setFormError] = useState(null);
  const [checking, setChecking] = useState(null);
  const [today] = useState(() => todayIn(me.church.timezone));
  const savedUnits = newsletter?.audience.units ?? [];
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    trigger,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(newsletterSchema),
    defaultValues: {
      subject: newsletter?.subject ?? '',
      body_html: newsletter?.body_html || '<p></p>',
      audience: {
        groups: newsletter?.audience.groups ?? ['subscribers'],
        unit_ids: savedUnits.filter(({ name }) => name !== null).map(({ id: unit }) => unit),
      },
      when: 'now',
      send_date: addDays(today, 1),
      send_time: '09:00',
    },
  });
  const [subject, bodyHtml, audience] = useWatch({ control, name: ['subject', 'body_html', 'audience'] });
  const count = useNewsletterAudience(audience);
  const values = newsletterPreview(me);
  const mailbox = overview.data?.mailbox;
  const cantGo = mailbox?.ready === false;

  const pickTemplate = (template) => {
    setValue('subject', template.subject, { shouldValidate: Boolean(errors.subject) });
    setValue('body_html', template.body_html, { shouldValidate: Boolean(errors.body_html) });
  };

  const failed = (error) => {
    const time = isApiError(error) ? error.fieldErrors.send_at?.[0] : null;
    const who = audienceError(error);
    if (time) setError('send_time', { type: 'server', message: time }, { shouldFocus: true });
    else if (who) setError('audience', { type: 'server', message: who }, { shouldFocus: true });
    else if (!applyServerErrors(error, setError, MESSAGE_FIELDS)) setFormError(error);
  };

  const saveDraft = async ({ subject: words, body_html: body, audience: to } = getValues()) => {
    const saved = await save.mutateAsync({ id, subject: words, body_html: body, audience: to });
    setId(saved.id);
    return saved;
  };
  /** A new one's page is its own from here, replaced so Back doesn't return to an empty form. */
  const settle = (saved) => {
    if (!newsletter) navigate(newsletterPath(saved.id), { replace: true });
  };

  /** Saving or testing needs only a subject: the words may come later. */
  const act = async (name, then) => {
    setFormError(null);
    if (!(await trigger('subject', { shouldFocus: true }))) return;
    setBusy(name);
    try {
      const saved = await saveDraft();
      await then(saved);
      settle(saved);
    } catch (error) {
      failed(error);
    } finally {
      setBusy(null);
    }
  };
  const onSave = () => act('save', () => toast.success('Draft saved'));
  const onTest = () =>
    act('test', async (saved) => {
      const { sent_to: address } = await test.mutateAsync(saved.id);
      toast.success(`A test is on its way to ${address}.`);
    });

  const onSubmit = async (form) => {
    setFormError(null);
    setBusy('count');
    // Counted again now, so the number they confirm is the number it goes to.
    let people;
    let room;
    try {
      const [counted, fresh] = await Promise.all([recount.mutateAsync(form.audience), overview.refetch({ throwOnError: true })]);
      people = counted.will_get;
      room = fresh.data.mailbox;
    } catch (error) {
      failed(error);
      return;
    } finally {
      setBusy(null);
    }
    if (form.when === 'now' && people === 0) {
      setError('audience', { type: 'count', message: NOBODY }, { shouldFocus: true });
      return;
    }
    const names = new Map([...savedUnits, ...(units.data ?? [])].map((unit) => [unit.id, unit.name]));
    const to = goesTo({ groups: form.audience.groups, units: form.audience.unit_ids.map((unit) => ({ name: names.get(unit) ?? null })) });
    setChecking({ form, to, people, mailbox: room });
  };
  // A refusal is shown on the form, so the check closes either way.
  const onConfirm = async () => {
    const { form } = checking;
    try {
      // What they confirmed, whatever was changed while it was counted.
      const saved = await saveDraft(form);
      await send.mutateAsync({ id: saved.id, send_at: form.when === 'later' ? sendAt(form.send_date, form.send_time) : null });
      toast.success(form.when === 'later' ? 'Newsletter scheduled' : 'Newsletter on its way');
      settle(saved);
    } catch (error) {
      failed(error);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <MailboxStrip mailbox={mailbox} />
      <form noValidate onSubmit={handleSubmit(onSubmit)} className={EDITOR_LAYOUT}>
        <div className={`flex flex-col gap-6 ${EDITOR_FORM}`}>
          <Card className="flex flex-col gap-5">
            <FormError error={formError} />
            <TemplatePicker onPick={pickTemplate} />
            <TextField
              label="Subject"
              hint={subjectHint(NEWSLETTER_PLACEHOLDERS)}
              error={errors.subject?.message}
              maxLength={SUBJECT_MAX}
              registration={register('subject')}
            />
            <Controller
              name="body_html"
              control={control}
              render={({ field, fieldState }) => (
                <RichTextEditor
                  label="Newsletter"
                  value={field.value}
                  onChange={field.onChange}
                  insertables={NEWSLETTER_PLACEHOLDERS}
                  images={images}
                  error={fieldState.error?.message}
                />
              )}
            />
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={onTest} loading={busy === 'test'} disabled={cantGo || busy !== null}>
                Send me a test
              </Button>
              <Button variant="secondary" onClick={onSave} loading={busy === 'save'} disabled={busy !== null}>
                Save draft
              </Button>
            </div>
          </Card>
          <SendCard
            control={control}
            today={today}
            units={units}
            count={count}
            lostUnit={savedUnits.some(({ name }) => name === null)}
            isDisabled={cantGo || busy !== null}
            isChecking={busy === 'count'}
          />
        </div>
        <MessagePreview firstName={values.first_name} values={values} subject={subject} bodyHtml={bodyHtml} note={signInNote(bodyHtml)} className={EDITOR_PREVIEW} />
      </form>
      {checking && <ConfirmDialog {...checkWords(checking)} onConfirm={onConfirm} isOpen onOpenChange={(open) => !open && setChecking(null)} />}
    </div>
  );
}
