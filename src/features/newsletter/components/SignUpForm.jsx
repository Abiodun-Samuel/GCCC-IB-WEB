import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, MailCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMyDetails } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
// The fields' own module, so the public pages don't load the date picker and the select.
import { TextField } from '@/components/ui/FormControls/TextFields';
import { Honeypot } from '@/components/ui/Honeypot/Honeypot';
import { PrivacyLink } from '@/features/privacy';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSignUpForNewsletter } from '../api/useNewsletterSignUp';
import { SIGN_UP_FIELDS, signUpSchema } from '../utils/signUpSchema';

/** After a sign-up: what happens next. Takes the focus, so a screen reader hears it. */
function SignedUp({ firstName, email, subscribed, onAnother }) {
  const heading = useRef(null);
  useEffect(() => heading.current?.focus(), []);
  const Icon = subscribed ? CircleCheck : MailCheck;

  return (
    <div className="flex flex-col items-start gap-3">
      <Icon className="size-6 text-success-ink" aria-hidden="true" />
      <p ref={heading} tabIndex={-1} className="text-section font-semibold text-ink outline-none">
        {subscribed ? `You’re subscribed, ${firstName}` : `Check your email, ${firstName}`}
      </p>
      <p className="text-ui wrap-anywhere text-ink-muted">
        {subscribed
          ? `Our next newsletter will come to ${email}. Every one has a link to unsubscribe.`
          : `Unless ${email} already gets our newsletter, we’ve sent it a link. Open it within 7 days to finish. If you can’t see it, look in your spam folder.`}
      </p>
      <Button variant="secondary" onClick={onAnother}>
        Use another email
      </Button>
    </div>
  );
}

/**
 * Signing up for the newsletter (owner, 2026-12-30, ADR 0067): a first name
 * and an email, filled in for someone signed in. They confirm by the link
 * they're emailed; someone signed in, using their own address, is subscribed
 * at once.
 */
export function SignUpForm() {
  const { first_name: firstName, email } = useMyDetails();
  const signUp = useSignUpForNewsletter();
  const [done, setDone] = useState(null);
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(signUpSchema), defaultValues: { first_name: firstName, email, website: '' } });

  // The session arrives after the page: fill in their details once it does, unless they've typed.
  useEffect(() => {
    reset((current) => ({ ...current, first_name: current.first_name || firstName, email: current.email || email }));
  }, [firstName, email, reset]);

  const onSubmit = (values) => {
    setFormError(null);
    signUp.mutate(values, {
      onSuccess: ({ status }) => setDone({ firstName: values.first_name, email: values.email, subscribed: status === 'subscribed' }),
      onError: (error) => {
        if (!applyServerErrors(error, setError, SIGN_UP_FIELDS)) setFormError(error);
      },
    });
  };

  if (done) {
    return (
      <SignedUp
        {...done}
        onAnother={() => {
          reset({ first_name: '', email: '', website: '' });
          setDone(null);
        }}
      />
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormError error={formError} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="First name" autoComplete="given-name" maxLength={60} error={errors.first_name?.message} registration={register('first_name')} />
        <TextField label="Email" type="email" inputMode="email" autoComplete="email" error={errors.email?.message} registration={register('email')} />
      </div>
      <Honeypot registration={register('website')} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PrivacyLink />
        <Button type="submit" loading={signUp.isPending} className="w-full sm:w-auto">
          Subscribe
        </Button>
      </div>
    </form>
  );
}
