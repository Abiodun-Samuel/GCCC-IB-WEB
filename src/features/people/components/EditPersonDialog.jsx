import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { useToast } from '@/components/ui/Toast/Toast';
import { todayIn } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { applyServerErrors } from '@/lib/forms/forms';
import { useUpdatePerson } from '../api/usePeople';
import { PERSON_FIELDS, personBody, personSchema } from '../utils/personSchema';
import { PersonFields } from './PersonFields';

/** The form's values for a person as the API sent them. */
const formValues = (person, countryCode) => ({
  source: person.source,
  first_name: person.first_name,
  last_name: person.last_name ?? '',
  phone: person.phone ? formatPhone(person.phone, countryCode) : '',
  whatsapp: person.whatsapp ? formatPhone(person.whatsapp, countryCode) : '',
  email: person.email ?? '',
  gender: person.gender ?? '',
  birth_day: person.birthday ? String(person.birthday.day) : '',
  birth_month: person.birthday ? String(person.birthday.month) : '',
  address: person.address ?? '',
  area: person.area ?? '',
  city: person.city ?? '',
  state: person.state ?? '',
  landmark: person.landmark ?? '',
  reached_place: person.reached_place ?? '',
  reached_on: person.reached_on ?? '',
  // A member's only (round C2): a first timer's edit never sends one.
  ...(person.membership === 'member' && { member_since: person.member_since ?? '' }),
});

/**
 * Edits a person's own details (not who has them, or their consent). A phone
 * that belongs to someone else in the church is refused with who added them.
 * Mount it only while it's open, so it always starts from the latest details.
 * @param {{ person: object, countryCode: string, timeZone: string, onClose: () => void }} props
 */
export function EditPersonDialog({ person, countryCode, timeZone, onClose }) {
  const toast = useToast();
  const updatePerson = useUpdatePerson(person.id);
  const [today] = useState(() => todayIn(timeZone));
  const member = person.membership === 'member';
  const [schema] = useState(() => personSchema(countryCode, { forCreate: false, today, member }));
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: formValues(person, countryCode) });

  const onSubmit = (values) => {
    setFormError(null);
    updatePerson.mutate(personBody(values, countryCode), {
      onSuccess: () => {
        toast.success('Details saved.');
        onClose();
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, PERSON_FIELDS)) setFormError(error);
      },
    });
  };

  return (
    <Modal title="Edit details" isOpen onOpenChange={(open) => !open && onClose()} className="sm:max-w-2xl">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <PersonFields form={{ register, control, errors }} today={today} member={member} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={updatePerson.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={updatePerson.isPending}>
            Save details
          </Button>
        </div>
      </form>
    </Modal>
  );
}
