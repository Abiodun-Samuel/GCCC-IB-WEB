import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useParams } from 'react-router';
import { z } from 'zod';
import { GENDERS } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { NameFields } from '@/components/ui/NameFields/NameFields';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { PasswordInput } from '@/components/ui/PasswordInput/PasswordInput';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { PrivacyLink } from '@/features/privacy';
import { isApiError } from '@/lib/api/errors';
import { applyServerErrors } from '@/lib/forms/forms';
import { countryName, toE164 } from '@/lib/format/phone';
import { emailField, passwordFields, passwordsMatch, personNameFields, phoneField } from '@/lib/forms/schemas';
import { useJoin, useJoinLink } from '../api/useJoin';
import { couldNotLoad } from '@/lib/api/queries';

const FIELDS = ['first_name', 'last_name', 'email', 'phone', 'gender', 'password', 'password_confirmation'];
const joinSchema = (countryCode) =>
  z
    .object({
      ...personNameFields('your'),
      email: emailField(),
      phone: phoneField(countryCode),
      gender: z.enum(['female', 'male'], 'Choose one.'),
      ...passwordFields,
    })
    .refine(...passwordsMatch);

function JoinForm({ token, church, onJoined }) {
  const join = useJoin(token);
  const [schema] = useState(() => joinSchema(church.country_code));
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', gender: '', password: '', password_confirmation: '' },
  });

  const onSubmit = (values) => {
    setFormError(null);
    join.mutate(
      { ...values, phone: toE164(values.phone, church.country_code) },
      {
        onSuccess: () => onJoined(values.first_name),
        onError: (error) => {
          if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  const field = (name) => ({ error: errors[name]?.message });

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <FormError error={formError} />
      <NameFields register={register} errors={errors} autoComplete />
      <FormField label="Email" {...field('email')}>
        {(f) => (
          <Input
            id={f.inputId}
            aria-describedby={f.describedBy}
            invalid={f.invalid}
            type="email"
            autoComplete="email"
            {...register('email')}
          />
        )}
      </FormField>
      <FormField
        label="Phone"
        hint={`Your ${countryName(church.country_code)} number. For another country, start with + and the country code.`}
        {...field('phone')}
      >
        {(f) => (
          <Input
            id={f.inputId}
            aria-describedby={f.describedBy}
            invalid={f.invalid}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            {...register('phone')}
          />
        )}
      </FormField>
      <Controller
        name="gender"
        control={control}
        render={({ field: radio, fieldState }) => (
          <RadioGroup
            label="Gender"
            options={GENDERS}
            value={radio.value}
            onChange={radio.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <FormField label="Password" hint="At least 12 characters." {...field('password')}>
        {(f) => (
          <PasswordInput
            id={f.inputId}
            aria-describedby={f.describedBy}
            invalid={f.invalid}
            autoComplete="new-password"
            {...register('password')}
          />
        )}
      </FormField>
      <FormField label="Type it again" {...field('password_confirmation')}>
        {(f) => (
          <PasswordInput
            id={f.inputId}
            aria-describedby={f.describedBy}
            invalid={f.invalid}
            autoComplete="new-password"
            {...register('password_confirmation')}
          />
        )}
      </FormField>
      <Button type="submit" loading={join.isPending}>
        Ask to join
      </Button>
      <PrivacyLink />
    </form>
  );
}

/** The public join page from the church's join link. New accounts wait for approval. */
export function JoinPage() {
  const { token } = useParams();
  const joinLink = useJoinLink(token);
  const [joinedAs, setJoinedAs] = useState(null);

  if (isApiError(joinLink.error) && joinLink.error.status === 404) {
    return (
      <AuthCard title="This link doesn’t work">
        <p className="text-ui text-ink-muted">This join link isn’t valid. Ask your church for a new one.</p>
      </AuthCard>
    );
  }

  if (joinedAs) {
    return (
      <AuthCard title="Request sent">
        <p className="text-ui text-ink-muted">
          {`Thanks, ${joinedAs}. An admin will look at your request, and we’ll email you when you can sign in.`}
        </p>
      </AuthCard>
    );
  }

  const church = joinLink.data?.church;

  return (
    <AuthCard
      title={church ? `Join ${church.name}` : 'Join your church'}
      description="Ask to join the follow-up team. Your church admin approves each request."
    >
      {joinLink.isPending && <FormSkeleton fields={6} />}
      {couldNotLoad(joinLink) && <ErrorState error={joinLink.error} onRetry={() => joinLink.refetch()} />}
      {church && <JoinForm token={token} church={church} onJoined={setJoinedAs} />}
    </AuthCard>
  );
}
