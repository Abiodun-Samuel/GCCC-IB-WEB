import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { SelectField, TextAreaField, TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormSkeleton, Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { timeZoneOptions } from '@/lib/format/geo';
import { countryName } from '@/lib/format/phone';
import { applyServerErrors } from '@/lib/forms/forms';
import { useUpdateChurchSettings } from '../api/useChurchSettings';

const FIELDS = ['name', 'tagline', 'about', 'timezone'];

const optionalText = (max) => z.string().trim().max(max, `Use ${max} characters or fewer.`);

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the church’s name.').max(120, 'Use 120 characters or fewer.'),
  tagline: optionalText(160),
  about: optionalText(600),
  timezone: z.string().min(1, 'Choose a time zone.'),
});

const formValues = (church) => ({
  name: church.name,
  tagline: church.tagline ?? '',
  about: church.about ?? '',
  timezone: church.timezone,
});

/** The time zones to choose from, with the church's own first if the browser doesn't list it (an older name). */
const zoneOptions = (current) => {
  const zones = timeZoneOptions();
  return zones.some((zone) => zone.value === current) ? zones : [{ value: current, label: current }, ...zones];
};

/** What the name is used for, and its short form when it has one (a name of one word doesn't). */
const nameHint = ({ name, short_name: shortName }) =>
  shortName === name
    ? 'The app and emails use it.'
    : `The app and emails use it. Where there’s little room, it’s shortened to “${shortName}”.`;

/** The fixed country, as a term and its value (the skeleton mirrors this row). */
function CountryRow({ children }) {
  return (
    <dl className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="text-ui text-ink-muted sm:w-28 sm:shrink-0">Country</dt>
      <dd className="min-w-0 break-words text-ui text-ink">{children}</dd>
    </dl>
  );
}

/**
 * What the church is called (its name, which the app and emails use, a tagline
 * and a line about it) and its time zone: an admin's or a super admin's to
 * change (round C2, spec 18.10). The name's short form is worked out from it,
 * so it's only shown (phase N). The country is shown, fixed: phone numbers are
 * checked against it.
 * @param {{ settings: object }} props `settings` is GET /church's data.
 */
export function ChurchIdentityForm({ settings }) {
  const toast = useToast();
  const update = useUpdateChurchSettings();
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: formValues(settings) });

  const onSubmit = ({ tagline, about, ...values }) => {
    setFormError(null);
    update.mutate(
      { ...values, tagline: tagline || null, about: about || null },
      {
        onSuccess: (saved) => {
          reset(formValues(saved));
          toast.success('Church details saved');
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Card>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <CountryRow>{countryName(settings.country_code)}</CountryRow>
        <TextField
          label="Church name"
          hint={nameHint(settings)}
          autoComplete="off"
          error={errors.name?.message}
          registration={register('name')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Tagline" autoComplete="off" error={errors.tagline?.message} registration={register('tagline')} />
          <SelectField control={control} name="timezone" label="Time zone" options={zoneOptions(settings.timezone)} />
        </div>
        <TextAreaField label="About" maxLength={600} error={errors.about?.message} registration={register('about')} />
        <Button type="submit" loading={update.isPending} className="self-start">
          Save changes
        </Button>
      </form>
    </Card>
  );
}

/** ChurchIdentityForm while the settings load: the country row, the name and its hint, the two fields, the About box and the button. */
export function ChurchIdentityFormSkeleton() {
  return (
    <Card aria-hidden="true">
      <div className="flex flex-col gap-5">
        <div data-skeleton-row="" className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <Skeleton className="h-5 w-16 sm:w-28" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="flex flex-col gap-1.5">
          <FormSkeleton fields={1} button={false} />
          <span className="flex h-4 items-center">
            <Skeleton className="h-3 w-80 max-w-full" />
          </span>
        </div>
        <FormSkeleton fields={2} columns={2} button={false} />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-20 w-full" />
        </div>
        <Skeleton control="md" className="w-32" data-skeleton-button="" />
      </div>
    </Card>
  );
}
