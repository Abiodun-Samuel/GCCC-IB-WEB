import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useSession } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { lastHeldOn, latestService, ServiceDateFields, useServices } from '@/features/services';
import { couldNotLoad } from '@/lib/api/queries';
import { firstNameOf, todayIn } from '@/lib/format/format';
import { applyServerErrors } from '@/lib/forms/forms';
import { useRecordVisit } from '../api/usePeople';
import { earliestNextVisit, nextVisitMakesMember } from '../utils/visits';

const FIELDS = ['service_id', 'held_on'];

const schema = z.object({
  service_id: z.string({ error: 'Choose a service.' }),
  held_on: z.string({ error: 'Choose the day.' }),
});

/** The service and day the form starts on: the service held most recently, and that day. */
function blank(services, today) {
  const service = latestService(services, today);
  return { service_id: service?.id ?? null, held_on: service ? lastHeldOn(service, today) : null };
}

/** The form, once the services are in. */
function VisitForm({ person, services, today, onClose }) {
  const toast = useToast();
  const record = useRecordVisit(person.id);
  const [formError, setFormError] = useState(null);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: blank(services, today) });
  const makesMember = nextVisitMakesMember(person);

  const onSubmit = (values) => {
    setFormError(null);
    record.mutate(values, {
      onSuccess: (saved) => {
        toast.success(saved.membership === 'member' ? `${saved.name} is now a member` : 'Visit recorded');
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, form.setError, FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <p className="text-ui text-ink-muted">{`Which service did ${firstNameOf(person)} come to?`}</p>
      <FormError error={formError} />
      <ServiceDateFields form={form} services={services} today={today} minValue={earliestNextVisit(person)} />
      {makesMember && (
        <Alert variant="warning">
          {`This is ${firstNameOf(person)}’s fifth visit. It makes them a member, and it can’t be taken back.`}
        </Alert>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={record.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={record.isPending}>
          {makesMember ? 'Record visit and make a member' : 'Record visit'}
        </Button>
      </div>
    </form>
  );
}

/**
 * Records a first timer's visit to a service (phase O): the service and its
 * day, starting on the service held most recently. The fifth visit makes them
 * a member, so the dialog says so before it's recorded. Archived services
 * aren't offered. Mount it only while it's open.
 * @param {{ person: object, onClose: () => void }} props
 */
export function RecordVisitDialog({ person, onClose }) {
  const { me } = useSession();
  const services = useServices();
  const today = todayIn(me.church.timezone);

  let body;
  if (services.isPending) body = <FormSkeleton fields={2} columns={2} />;
  else if (couldNotLoad(services))
    body = <ErrorState error={services.error} onRetry={() => services.refetch()} />;
  else {
    body = (
      <VisitForm
        person={person}
        services={services.data.filter((service) => !service.archived)}
        today={today}
        onClose={onClose}
      />
    );
  }

  return (
    <Modal title="Record a visit" isOpen onOpenChange={(open) => !open && onClose()}>
      {body}
    </Modal>
  );
}
