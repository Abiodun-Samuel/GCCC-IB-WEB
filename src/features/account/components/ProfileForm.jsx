import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { GENDERS } from '@/app/session';
import { BirthdayField } from '@/components/ui/BirthdayField/BirthdayField';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormField } from '@/components/ui/FormField/FormField';
import { FormSection } from '@/components/ui/FormSection/FormSection';
import { Input } from '@/components/ui/Input/Input';
import { NameFields } from '@/components/ui/NameFields/NameFields';
import { RadioField, TextField } from '@/components/ui/FormControls/FormControls';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { countryName, formatPhone, toE164 } from '@/lib/format/phone';
import { checkBirthday, optionalPhoneField, personNameFields } from '@/lib/forms/schemas';
import { useUpdateMe } from '../api/useAccount';

/** The home address's parts, as for people (2D item 1). */
const ADDRESS = [
  { name: 'address', label: 'Street address', max: 255, wide: true },
  { name: 'area', label: 'Area', max: 80 },
  { name: 'city', label: 'City or town', max: 80 },
  { name: 'state', label: 'State', max: 80 },
  { name: 'landmark', label: 'Nearest landmark', max: 120 },
];
const FIELDS = ['first_name', 'last_name', 'phone', 'whatsapp', 'gender', 'birth_day', 'birth_month', 'birth_year', ...ADDRESS.map((part) => part.name)];

const profileSchema = (countryCode) =>
  z
    .object({
      ...personNameFields('your'),
      phone: optionalPhoneField(countryCode),
      whatsapp: optionalPhoneField(countryCode),
      gender: z.enum(['female', 'male'], { message: 'Choose one.' }),
      birth_day: z.string(),
      birth_month: z.string(),
      birth_year: z.string(),
      ...Object.fromEntries(ADDRESS.map((part) => [part.name, z.string().max(part.max, `Keep it to ${part.max} characters.`)])),
    })
    .superRefine(checkBirthday);

/** The form's values from the account, as shown (phones in local form, empty for none). */
const formValues = (account, countryCode) => ({
  first_name: account.first_name ?? '',
  last_name: account.last_name ?? '',
  phone: formatPhone(account.phone, countryCode),
  whatsapp: formatPhone(account.whatsapp, countryCode),
  gender: account.gender ?? '',
  birth_day: account.birthday ? String(account.birthday.day) : '',
  birth_month: account.birthday ? String(account.birthday.month) : '',
  birth_year: account.birthday?.year ? String(account.birthday.year) : '',
  ...Object.fromEntries(ADDRESS.map((part) => [part.name, account[part.name] ?? ''])),
});

const number = (value) => (value ? Number(value) : null);
const text = (value) => value.trim() || null;

/**
 * Your own details (My profile, 2D item 1): name, email (shown, locked: only
 * an admin changes it), phone, WhatsApp, gender, date of birth and home
 * address. Phones are shown in local form and saved as E.164; an empty
 * answer is saved as none.
 * @param {{ account: object, church: { country_code: string } }} props
 */
export function ProfileForm({ account, church }) {
  const toast = useToast();
  const updateMe = useUpdateMe();
  const countryCode = church.country_code;
  const [schema] = useState(() => profileSchema(countryCode));
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: formValues(account, countryCode) });

  const onSubmit = (values) => {
    setFormError(null);
    const body = {
      first_name: values.first_name,
      last_name: values.last_name,
      phone: values.phone ? toE164(values.phone, countryCode) : null,
      whatsapp: values.whatsapp ? toE164(values.whatsapp, countryCode) : null,
      gender: values.gender,
      birth_day: number(values.birth_day),
      birth_month: number(values.birth_month),
      birth_year: number(values.birth_year),
      ...Object.fromEntries(ADDRESS.map((part) => [part.name, text(values[part.name])])),
    };
    updateMe.mutate(body, {
      onSuccess: (me) => {
        reset(formValues(me.account, countryCode));
        toast.success('Profile saved');
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
      },
    });
  };

  const phoneHint = `Your ${countryName(countryCode)} number. For another country, start with + and the country code.`;

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <FormError error={formError} />
      <FormSection title="About you" columns={2}>
        <div className="sm:col-span-2">
          <NameFields register={register} errors={errors} autoComplete />
        </div>
        <FormField label="Email" hint="Only your church admin can change it.">
          {(field) => <Input id={field.inputId} aria-describedby={field.describedBy} value={account.email} readOnly className="bg-surface-muted text-ink-muted" />}
        </FormField>
        <RadioField control={control} name="gender" label="Gender" options={GENDERS} />
        <TextField label="Phone" type="tel" inputMode="tel" autoComplete="tel" hint={phoneHint} optional error={errors.phone?.message} registration={register('phone')} />
        <TextField label="WhatsApp" type="tel" inputMode="tel" hint="If it isn’t your phone number." optional error={errors.whatsapp?.message} registration={register('whatsapp')} />
        <div className="sm:col-span-2">
          <BirthdayField control={control} label="Date of birth" optional withYear />
        </div>
      </FormSection>
      <FormSection title="Home address" columns={2}>
        {ADDRESS.map((part) => (
          <div key={part.name} className={part.wide ? 'sm:col-span-2' : undefined}>
            <TextField label={part.label} optional maxLength={part.max} error={errors[part.name]?.message} registration={register(part.name)} />
          </div>
        ))}
      </FormSection>
      <Button type="submit" loading={updateMe.isPending} className="self-start">
        Save profile
      </Button>
    </form>
  );
}
