import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, Ticket } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { FormError } from '@/components/ui/FormError/FormError';
import { TextField } from '@/components/ui/FormControls/TextFields';
import { Honeypot } from '@/components/ui/Honeypot/Honeypot';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { useToast } from '@/components/ui/Toast/Toast';
import { PrivacyLink } from '@/features/privacy';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { isValidPhone } from '@/lib/format/phone';
import { useMyRegistration, useRegisterVisitor } from '../api/useEvents';
import { churchDay, churchMoment } from '../utils/eventTime';
import { answersBody, answersSchema, blankAnswers } from '../utils/questions';
import { AnswerFields } from './AnswerFields';

const VISITOR_FIELDS = ['first_name', 'last_name', 'phone', 'email'];

/** The server's 422 on its fields (`answers.{key}` for the questions); false when it isn't one. */
function showServerErrors(error, setError) {
  if (!isApiError(error)) return false;
  const failed = Object.entries(error.fieldErrors).filter(([field, messages]) => {
    const known = VISITOR_FIELDS.includes(field) || field.startsWith('answers.');
    if (known && typeof messages?.[0] === 'string') setError(field, { type: 'server', message: messages[0] }, { shouldFocus: true });
    return known;
  });
  return failed.length > 0;
}

/** Why registration isn't open, in words, with the way in for a visitor to a members-only event. */
function NotOpen({ event }) {
  const location = useLocation();
  const { state, opens_at: opensAt } = event.registration;
  if (state === 'off') {
    return <p className="text-ui text-ink-muted">{event.timing === 'past' ? 'This event has passed.' : 'No registration needed. Just come.'}</p>;
  }
  if (state === 'not_yet') return <p className="text-ui text-ink-muted">{`Registration opens on ${churchDay(opensAt, event.time_zone)}.`}</p>;
  if (state === 'members') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-ui text-ink-muted">This event is for members. Sign in to register.</p>
        {/* Signing in comes back here (PublicOnly sends them to `from`). */}
        <Link to="/sign-in" state={{ from: location.pathname }} variant="button">
          Sign in
        </Link>
      </div>
    );
  }
  return <p className="text-ui text-ink-muted">Registration has closed.</p>;
}

/** After registering: their thanks, taking the focus so a screen reader hears it. */
function Registered({ children }) {
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p ref={ref} tabIndex={-1} className="flex items-start gap-2 text-ui font-medium text-ink outline-none">
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-success-ink" aria-hidden="true" />
      {children}
    </p>
  );
}

/** A visitor's registration: names, phone, an email if they like, and the event's questions. */
function VisitorForm({ event, countryCode }) {
  const send = useRegisterVisitor(event.slug);
  const [formError, setFormError] = useState(null);
  const [done, setDone] = useState(null);
  const schema = z.object({
    first_name: z.string().trim().min(1, 'Enter your first name.').max(60, 'Keep it under 60 characters.'),
    last_name: z.string().trim().min(1, 'Enter your last name.').max(60, 'Keep it under 60 characters.'),
    phone: z
      .string()
      .trim()
      .min(1, 'Enter your phone number.')
      .refine((value) => !countryCode || isValidPhone(value, countryCode), 'Enter a valid phone number.'),
    email: z.string().trim().max(254).refine((value) => value === '' || z.email().safeParse(value).success, 'Enter a valid email address.'),
    answers: answersSchema(event.questions),
    website: z.string().optional(),
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { first_name: '', last_name: '', phone: '', email: '', answers: blankAnswers(event.questions), website: '' },
  });

  if (done) {
    return (
      <Registered>
        <span className="min-w-0 wrap-break-word">
          {`Thank you, ${done.name}. You’re registered for ${event.title}.`}
          {done.email && ` We’re sending a confirmation to ${done.email}.`}
        </span>
      </Registered>
    );
  }

  const onSubmit = (values) => {
    setFormError(null);
    send.mutate(
      {
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim() || null,
        answers: answersBody(event.questions, values.answers),
        website: values.website ?? '',
      },
      {
        onSuccess: () => setDone({ name: values.first_name.trim(), email: values.email.trim() }),
        onError: (error) => {
          if (!showServerErrors(error, setError)) setFormError(error);
        },
      },
    );
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormError error={formError} />
      <TextField label="First name" autoComplete="given-name" error={errors.first_name?.message} registration={register('first_name')} />
      <TextField label="Last name" autoComplete="family-name" error={errors.last_name?.message} registration={register('last_name')} />
      <TextField label="Phone" type="tel" inputMode="tel" autoComplete="tel" error={errors.phone?.message} registration={register('phone')} />
      <TextField
        label="Email"
        hint="For your confirmation and emails about this event."
        optional
        type="email"
        inputMode="email"
        autoComplete="email"
        error={errors.email?.message}
        registration={register('email')}
      />
      <AnswerFields questions={event.questions} form={{ register, control, errors }} />
      <Honeypot registration={register('website')} />
      <Button type="submit" loading={send.isPending}>
        Register
      </Button>
    </form>
  );
}

/** A signed-in person's registration: their details are their account's; they answer the questions, or cancel. */
function MemberForm({ event }) {
  const { register: registerMe, cancel } = useMyRegistration(event.id);
  const toast = useToast();
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(z.object({ answers: answersSchema(event.questions) })), defaultValues: { answers: blankAnswers(event.questions) } });

  if (event.registered) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Registered>You’re registered.</Registered>
        {event.registration.state === 'open' && (
        <Button
          variant="secondary"
          loading={cancel.isPending}
          onClick={() =>
            cancel.mutate(undefined, {
              onSuccess: () => toast.success('Your registration is cancelled.'),
              onError: (error) => toast.error(errorMessage(error)),
            })
          }
        >
          Cancel my registration
        </Button>
        )}
      </div>
    );
  }

  const onSubmit = (values) => {
    setFormError(null);
    registerMe.mutate(
      { answers: answersBody(event.questions, values.answers) },
      {
        onSuccess: () => toast.success('You’re registered.'),
        onError: (error) => {
          if (!showServerErrors(error, setError)) setFormError(error);
        },
      },
    );
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormError error={formError} />
      <p className="text-caption text-ink-muted">You’re signed in: your name, phone and email go with it.</p>
      <AnswerFields questions={event.questions} form={{ register, control, errors }} />
      <Button type="submit" loading={registerMe.isPending}>
        Register
      </Button>
    </form>
  );
}

/**
 * An event's registration (item 9): why it isn't open when it isn't, the
 * form when it is (a visitor's, or a signed-in person's), and once
 * registered, that they are (and, signed in, how to cancel). A card on the
 * public page; on the dashboard (`look="dashboard"`) a Panel with its round
 * icon (design A).
 * @param {{ event: object, signedIn: boolean, countryCode: string | null, look?: 'public' | 'dashboard' }} props
 */
export function RegistrationPanel({ event, signedIn, countryCode, look = 'public' }) {
  const headingId = useId();
  const { state, closes_at: closesAt } = event.registration;
  const open = state === 'open';
  const registeredMember = signedIn && event.registered;

  const body = (
    <>
      {open || registeredMember ? (
        signedIn ? (
          <MemberForm event={event} />
        ) : (
          <VisitorForm event={event} countryCode={countryCode} />
        )
      ) : (
        <NotOpen event={event} />
      )}
      {open && !registeredMember && <PrivacyLink />}
      {open && closesAt && <p className="text-caption text-ink-muted">{`Registration closes ${churchMoment(closesAt, event.time_zone)}.`}</p>}
    </>
  );

  if (look === 'dashboard') {
    return (
      <Panel icon={Ticket} title="Registration">
        <div className="flex flex-col gap-4">{body}</div>
      </Panel>
    );
  }
  return (
    <Card aria-labelledby={headingId} className="flex flex-col gap-4">
      <h2 id={headingId} className="flex items-center gap-2 text-section font-semibold text-ink">
        <Ticket className="size-4 text-accent" aria-hidden="true" />
        Registration
      </h2>
      {body}
    </Card>
  );
}
