import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useSession, useSessionActions } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { TextField } from '@/components/ui/FormControls/FormControls';
// Straight from PhoneFields, not the barrel (Task 7), so pages without a phone field don't load the phone examples.
import { PhoneField, WhatsappField } from '@/components/ui/FormControls/PhoneFields';
import { Honeypot } from '@/components/ui/Honeypot/Honeypot';
import { ProgressBar } from '@/components/ui/ProgressBar/ProgressBar';
import { FormSkeleton, Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { APP_NAME } from '@/lib/brand/appName';
import { isApiError } from '@/lib/api/errors';
import { PrivacyLink } from '@/features/privacy';
import { couldNotLoad } from '@/lib/api/queries';
import { useFirstTimerForm, useSendFirstTimerForm } from '../api/useFirstTimerForm';
import { QuestionField } from '../components/FirstTimerQuestions';
import { ALWAYS_ASKED, asQuestions, firstTimerBody, firstTimerDefaults, firstTimerSchema, formSteps, questionFields, stepFields } from '../utils/questions';

/**
 * The name, phone and email the form always asks, at the top of "About you".
 * The phone the way people write it here (0803…, sent in international form),
 * and WhatsApp the same number unless they untick it (phase O). The email is
 * required: the welcome and every message after the form go there (phase R,
 * ADR 0054).
 */
function AlwaysAsked({ church, form: { register, control, errors } }) {
  return (
    <>
      <TextField label="First name" error={errors.first_name?.message} autoComplete="given-name" registration={register('first_name')} />
      <TextField
        label="Last name"
        optional
        error={errors.last_name?.message}
        autoComplete="family-name"
        registration={register('last_name')}
      />
      <div className="flex flex-col gap-3 sm:col-span-2">
        <PhoneField control={control} name="phone" countryCode={church.country_code} />
        <WhatsappField control={control} name="whatsapp" sameName="whatsapp_same" countryCode={church.country_code} />
      </div>
      <div className="sm:col-span-2">
        <TextField
          label="Email"
          hint="We’ll send your welcome here."
          error={errors.email?.message}
          type="email"
          inputMode="email"
          autoComplete="email"
          registration={register('email')}
        />
      </div>
    </>
  );
}

/** The step's shape while the form loads: its progress, heading, fields and button. */
function StepSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-1.5 w-full" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-3.5 w-48" />
      </div>
      <FormSkeleton fields={4} columns={2} button={false} />
      <Skeleton control="md" className="w-24 self-end" />
    </div>
  );
}

/**
 * The form, one step at a time (2D item 4): each section with something to
 * ask is a step, with its progress. Next checks the step first; Back keeps
 * the answers. The consent line and Send are on the last step. The heading
 * takes focus on each new step, so a screen reader hears where they are.
 */
function FirstTimerForm({ church, layout }) {
  const navigate = useNavigate();
  const send = useSendFirstTimerForm();
  const headingId = useId();
  const heading = useRef(null);
  const moved = useRef(false);
  const [questions] = useState(() => asQuestions(layout));
  const [steps] = useState(() => formSteps(questions));
  const [schema] = useState(() => firstTimerSchema(church, questions));
  const [index, setIndex] = useState(0);
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    trigger,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: firstTimerDefaults(questions, church) });
  const form = { register, control, errors };
  const step = steps[index];
  const last = index === steps.length - 1;

  // Not on the first render: only after a move between steps.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [index]);

  const goTo = (target) => {
    moved.current = true;
    setIndex(target);
  };

  /** The first step with one of these fields, to show its errors. */
  const goToFirstWith = (fields) => {
    const target = steps.findIndex((candidate) => stepFields(candidate).some((field) => fields.includes(field)));
    if (target >= 0 && target !== index) goTo(target);
  };

  const onNext = async () => {
    if (await trigger(stepFields(step))) goTo(index + 1);
  };

  /** The server's 422 on the fields (the church's own under custom.{key}); false when it isn't one. */
  const showServerErrors = (error) => {
    if (!isApiError(error)) return false;
    const fields = [...ALWAYS_ASKED, ...questions.flatMap(questionFields)];
    const failed = fields.filter((field) => {
      const message = error.fieldErrors[field]?.[0] ?? error.fieldErrors[`custom.${field}`]?.[0];
      if (typeof message === 'string') setError(field, { type: 'server', message });
      return typeof message === 'string';
    });
    goToFirstWith(failed);
    return failed.length > 0;
  };

  const onSubmit = (values) => {
    setFormError(null);
    send.mutate(firstTimerBody(values, church, questions), {
      onSuccess: () =>
        navigate('/first-timer/thanks', { state: { firstName: values.first_name.trim(), churchName: church.name } }),
      onError: (error) => {
        if (!showServerErrors(error)) setFormError(error);
      },
    });
  };

  // Enter in a field moves on, like Next, until the last step sends.
  const submit = (event) => {
    if (last) return handleSubmit(onSubmit, (invalid) => goToFirstWith(Object.keys(invalid)))(event);
    event.preventDefault();
    return onNext();
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      <ProgressBar label={`Step ${index + 1} of ${steps.length}`} value={index + 1} max={steps.length} />
      <FormError error={formError} />
      <section key={step.id} aria-labelledby={headingId} className="flex flex-col gap-5 motion-safe:animate-step-in">
        <div className="flex items-start gap-3">
          <step.icon className="mt-0.5 size-5 shrink-0 text-ink-subtle" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <h2 id={headingId} ref={heading} tabIndex={-1} className="text-section font-semibold text-ink outline-none">
              {step.title}
            </h2>
            <p className="text-caption text-ink-muted">{step.description}</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {step.id === 'about' && <AlwaysAsked church={church} form={form} />}
          {step.questions.map((question) => (
            <QuestionField key={question.key} question={question} form={form} />
          ))}
        </div>
      </section>
      <Honeypot registration={register('website')} />
      {last && (
        <div className="flex flex-col gap-1">
          <p className="text-caption text-ink-muted">
            {`By sending this form you agree that ${church.name} may contact you by phone, WhatsApp and email. You can ask us to stop at any time.`}
          </p>
          <PrivacyLink />
        </div>
      )}
      {/* On a phone the step's buttons stay in reach at the bottom of the screen. */}
      <div className="sticky bottom-0 -mx-6 flex gap-3 border-t border-line bg-surface px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:border-0 sm:p-0">
        {index > 0 && (
          <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={send.isPending}>
            Back
          </Button>
        )}
        {/* Two elements, not one changing: React re-renders while the browser
            still handles the click on Next, and a button turned into a submit
            button by then would send the form from step 3 (found in E2E). */}
        {last ? (
          <Button
            key="send"
            type="submit"
            loading={send.isPending}
            className="ml-auto"
            // Send takes Next's place: the second click of a double-click on Next
            // (detail 2) lands here before they've seen the last step or the consent line.
            onClick={(event) => event.detail > 1 && event.preventDefault()}
          >
            Send
          </Button>
        ) : (
          <Button key="next" onClick={onNext} className="ml-auto">
            Next
          </Button>
        )}
      </div>
    </form>
  );
}

/**
 * On a device someone is signed in on (a staff tablet passed along a row),
 * anyone could leave the form and open that account: say so, with Sign out.
 */
function SignedInNotice() {
  const session = useSession();
  const { signOut } = useSessionActions();
  if (session.status !== 'staff') return null;

  return (
    <Alert
      variant="warning"
      className="mb-5"
      action={
        <Button variant="secondary" size="sm" onClick={() => signOut({ evenIfUnreachable: true })}>
          Sign out
        </Button>
      }
    >
      You’re signed in on this device. Anyone using it can open your account. Sign out before you hand it to someone.
    </Alert>
  );
}

/**
 * The church's public first-timer form (phase 2B design 4, 2D item 4), one
 * step at a time, open to anyone, signed in or not, so a church tablet can
 * show it.
 */
export function FirstTimerFormPage() {
  const form = useFirstTimerForm();

  if (isApiError(form.error) && form.error.status === 404) {
    return (
      <AuthCard title="This form isn’t open">
        <p className="text-ui text-ink-muted">Ask someone from the church for the right link.</p>
      </AuthCard>
    );
  }

  const church = form.data?.church;
  // Its room is kept while the form loads, so the questions don't move down when it arrives.
  const logo = (form.isPending || church?.logo_url) && (
    <BrandMark name={church?.name ?? APP_NAME} logoUrl={church?.logo_url} loading={form.isPending} />
  );

  return (
    <AuthCard
      width="wide"
      title={church ? `Welcome to ${church.name}` : 'Welcome'}
      description="We’re glad you came. Tell us a little about yourself so we can keep in touch."
      icon={logo}
    >
      <SignedInNotice />
      {form.isPending && <StepSkeleton />}
      {couldNotLoad(form) && <ErrorState error={form.error} onRetry={() => form.refetch()} />}
      {church && <FirstTimerForm church={church} layout={form.data.questions} />}
    </AuthCard>
  );
}
