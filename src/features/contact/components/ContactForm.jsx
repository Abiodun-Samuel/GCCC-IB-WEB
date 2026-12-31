import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMyDetails } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
// The fields' own module, so the public pages don't load the date picker and the select.
import { TextAreaField, TextField } from '@/components/ui/FormControls/TextFields';
import { Honeypot } from '@/components/ui/Honeypot/Honeypot';
import { NameFields } from '@/components/ui/NameFields/NameFields';
import { FormSent, useSendForm } from '@/features/forms';
import { PrivacyLink } from '@/features/privacy';
import { applyServerErrors } from '@/lib/forms/forms';
import { CONTACT_FIELDS, contactBody, contactSchema } from '../utils/contactSchema';

/**
 * The contact form (owner, 2026-12-30, ADR 0066): who's writing, how to
 * answer them (an email; a phone if they like), and their message. Signed
 * in, their own details are filled in. It reaches the church's email, and
 * the dashboard's Form responses.
 * @param {{ countryCode: string | null }} props the church's, to check the phone; null until its details load
 */
export function ContactForm({ countryCode }) {
  const mine = useMyDetails();
  const send = useSendForm();
  const [sentBy, setSentBy] = useState(null);
  const [formError, setFormError] = useState(null);
  const blank = { ...mine, subject: '', message: '', website: '' };
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(contactSchema(countryCode)), defaultValues: blank });

  // The session arrives after the page: fill in their details once it does, unless they've typed.
  const { first_name: firstName, last_name: lastName, email, phone } = mine;
  useEffect(() => {
    reset((current) => ({
      ...current,
      first_name: current.first_name || firstName,
      last_name: current.last_name || lastName,
      email: current.email || email,
      phone: current.phone || phone,
    }));
  }, [firstName, lastName, email, phone, reset]);

  const onSubmit = (values) => {
    setFormError(null);
    send.mutate(contactBody(values), {
      onSuccess: () => setSentBy(values.first_name),
      onError: (error) => {
        if (!applyServerErrors(error, setError, CONTACT_FIELDS)) setFormError(error);
      },
    });
  };

  if (sentBy) {
    return (
      <FormSent
        firstName={sentBy}
        noun="message"
        next="We’ll reply to the email address you gave."
        onAnother={() => {
          reset(blank);
          setSentBy(null);
        }}
      />
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormError error={formError} />
      <NameFields register={register} errors={errors} autoComplete />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Email" type="email" inputMode="email" autoComplete="email" error={errors.email?.message} registration={register('email')} />
        <TextField label="Phone" optional type="tel" inputMode="tel" autoComplete="tel" error={errors.phone?.message} registration={register('phone')} />
      </div>
      <TextField label="Subject" maxLength={120} autoComplete="off" error={errors.subject?.message} registration={register('subject')} />
      <TextAreaField label="Message" rows={6} className="lg:min-h-56" maxLength={5000} error={errors.message?.message} registration={register('message')} />
      <Honeypot registration={register('website')} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PrivacyLink />
        <Button type="submit" loading={send.isPending} className="w-full sm:w-auto">
          Send message
        </Button>
      </div>
    </form>
  );
}
