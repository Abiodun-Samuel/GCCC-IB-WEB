import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
// The fields' own modules, so the public page doesn't load the date picker and the select.
import { RadioField } from '@/components/ui/FormControls/RadioField';
import { TextAreaField, TextField } from '@/components/ui/FormControls/TextFields';
import { Honeypot } from '@/components/ui/Honeypot/Honeypot';
import { PrivacyLink } from '@/features/privacy';
import { isApiError } from '@/lib/api/errors';
import { useSendForm } from '../api/useSendForm';
import { formBody, formSchema, SHARE_OPTIONS } from '../utils/formSchema';
import { FormSent } from './FormSent';

const SERVER_FIELDS = { first_name: 'first_name', last_name: 'last_name', phone: 'phone', message: 'message', wants_to_share: 'share' };

/**
 * One of the church's forms (owner, 2026-12-11, item 7): first and last
 * name, phone and the message, all needed; a testimony also asks whether
 * they'd share it in church. Signed in, their names and phone are filled in.
 * @param {{
 *   kind: (typeof import('../utils/formKinds').FORM_KINDS)[number],
 *   churchName: string,
 *   countryCode: string | null,
 *   defaults: { first_name: string, last_name: string, phone: string },
 *   draft: { first_name: string, last_name: string, phone: string, message: string } | null,
 *   onDraftChange: (draft: object | null) => void,
 * }} props `countryCode`: the church's, to check the phone; null until its details load.
 *   `draft`: what was typed on another form's tab, kept by the page so choosing a
 *   tab never loses it; `onDraftChange` hears every change.
 */
export function ReachOutForm({ kind, churchName, countryCode, defaults, draft, onDraftChange }) {
  const headingId = useId();
  const send = useSendForm();
  const [sentBy, setSentBy] = useState(null);
  const [formError, setFormError] = useState(null);
  const blank = { ...defaults, message: '', share: undefined, website: '' };
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(formSchema(kind, countryCode)), defaultValues: { ...blank, ...draft } });

  // The page keeps what's typed (all but the share choice), for the next tab.
  const [firstName, lastName, phone, message] = useWatch({ control, name: ['first_name', 'last_name', 'phone', 'message'] });
  useEffect(() => {
    onDraftChange({ first_name: firstName, last_name: lastName, phone, message });
  }, [firstName, lastName, phone, message, onDraftChange]);

  // The session arrives after the page: fill in their details once it does, unless they've typed.
  useEffect(() => {
    reset((current) => ({
      ...current,
      first_name: current.first_name || defaults.first_name,
      last_name: current.last_name || defaults.last_name,
      phone: current.phone || defaults.phone,
    }));
  }, [defaults.first_name, defaults.last_name, defaults.phone, reset]);

  const onSubmit = (values) => {
    setFormError(null);
    send.mutate(formBody(kind, values), {
      onSuccess: () => {
        setSentBy(values.first_name.trim());
        onDraftChange(null);
      },
      onError: (error) => {
        const failed = isApiError(error)
          ? Object.entries(SERVER_FIELDS).filter(([server, field]) => {
            const message = error.fieldErrors[server]?.[0];
            if (typeof message === 'string') setError(field, { type: 'server', message }, { shouldFocus: true });
            return typeof message === 'string';
          })
          : [];
        if (failed.length === 0) setFormError(error);
      },
    });
  };

  const sendAnother = () => {
    // A new form, their own details still filled in when they're signed in.
    reset(blank);
    setSentBy(null);
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id={headingId} className="text-title font-semibold text-ink">
          {kind.title}
        </h2>
        <p className="max-w-prose text-section text-ink-muted">{kind.body(churchName)}</p>
      </div>

      {sentBy ? (
        <FormSent
          firstName={sentBy}
          noun={kind.noun}
          next="Someone from the church may call or message you on the number you gave."
          onAnother={sendAnother}
        />
      ) : (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <FormError error={formError} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="First name" error={errors.first_name?.message} autoComplete="given-name" registration={register('first_name')} />
            <TextField label="Last name" error={errors.last_name?.message} autoComplete="family-name" registration={register('last_name')} />
            <div className="sm:col-span-2">
              <TextField
                label="Phone"
                hint=""
                error={errors.phone?.message}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                registration={register('phone')}
              />
            </div>
          </div>
          <TextAreaField
            label={kind.messageLabel}
            placeholder={kind.placeholder}
            rows={6}
            maxLength={5000}
            error={errors.message?.message}
            registration={register('message')}
          />
          {kind.id === 'testimony' && (
            <RadioField control={control} name="share" label="Would you like to share it in church?" options={SHARE_OPTIONS} />
          )}
          <Honeypot registration={register('website')} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PrivacyLink />
            <Button type="submit" loading={send.isPending} className="w-full sm:w-auto">
              {kind.submitLabel}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
