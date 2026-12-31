import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { FormSection } from '@/components/ui/FormSection/FormSection';
import { FormSkeleton, Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useUpdateChurchSettings } from '../api/useChurchSettings';
import { PROFILE_FIELDS, profileBody, profileValues, withProfile } from '../utils/profile';
import { ChurchProfileFields, ChurchProfileFieldsSkeleton } from './ChurchProfileFields';

const FIELDS = ['sign_off_name', ...PROFILE_FIELDS];

/** The emails' part of the form, shared by the form and its skeleton. */
const EMAILS = {
  title: 'Emails',
  description: 'Who signs the emails the app sends by itself, over the church’s name. An email someone sends has their own name.',
  icon: Mail,
};

const schemaFor = (countryCode) =>
  withProfile({ sign_off_name: z.string().trim().max(120, 'Use 120 characters or fewer.') }, countryCode);

const formValues = (settings) => ({ sign_off_name: settings.sign_off_name ?? '', ...profileValues(settings) });

/**
 * The emails' sign-off, and where the church is, how to reach it and its
 * social links (round C2): all optional, an admin's or a super admin's to
 * change.
 * @param {{ settings: object }} props `settings` is GET /church's data.
 */
export function ChurchContactForm({ settings }) {
  const toast = useToast();
  const update = useUpdateChurchSettings();
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schemaFor(settings.country_code)), defaultValues: formValues(settings) });

  const onSubmit = ({ sign_off_name, ...profile }) => {
    setFormError(null);
    update.mutate(
      { sign_off_name: sign_off_name || null, ...profileBody(profile, settings.country_code) },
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
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
        <FormError error={formError} />
        <FormSection {...EMAILS}>
          <TextField
            label="Email sign-off"
            autoComplete="off"
            placeholder="Church Admin"
            error={errors.sign_off_name?.message}
            registration={register('sign_off_name')}
          />
        </FormSection>
        <ChurchProfileFields register={register} errors={errors} />
        <Button type="submit" loading={update.isPending} className="self-start">
          Save changes
        </Button>
      </form>
    </Card>
  );
}

/** ChurchContactForm while the settings load: each part's title, its fields, then the button. */
export function ChurchContactFormSkeleton() {
  return (
    <Card aria-hidden="true">
      <div className="flex flex-col gap-6">
        <FormSection {...EMAILS} columns={1}>
          <FormSkeleton fields={1} columns={2} button={false} />
        </FormSection>
        <ChurchProfileFieldsSkeleton />
        <Skeleton control="md" className="w-32" data-skeleton-button="" />
      </div>
    </Card>
  );
}
