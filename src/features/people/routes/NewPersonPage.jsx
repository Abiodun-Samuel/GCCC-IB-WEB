import { zodResolver } from '@hookform/resolvers/zod';
import { Contact } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { CheckboxField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { useToast } from '@/components/ui/Toast/Toast';
import { todayIn } from '@/lib/format/format';
import { isValidPhone, toE164 } from '@/lib/format/phone';
import { applyServerErrors } from '@/lib/forms/forms';
import { useAssignees, useCreatePerson, usePhoneCheck } from '../api/usePeople';
import { PersonFields } from '../components/PersonFields';
import { PhoneMatchNotice } from '../components/PhoneMatchNotice';
import { FIRST_TIMERS_PATH, MEMBERS_PATH, personPath } from '../utils/paths';
import { PERSON_FIELDS, personBody, personSchema } from '../utils/personSchema';

/** What each kind of person is called while being added (phase O), and the list they go back to. */
const KINDS = Object.freeze({
  first_timer: {
    title: 'Add a first timer',
    description:
      'Someone who visited, or someone you met outside church. They’re assigned to you unless you choose someone else.',
    back: { to: FIRST_TIMERS_PATH, label: 'First timers' },
    button: 'Add first timer',
    added: 'First timer added',
  },
  member: {
    title: 'Add a member',
    description:
      'Someone who already belongs to the church. To let them sign in, invite them from Members once they’re added.',
    back: { to: MEMBERS_PATH, label: 'Members' },
    button: 'Add member',
    added: 'Member added',
  },
});

/**
 * Add a first timer by hand (people core spec 7.1): how they came in
 * (evangelism, outreach or personal, phase A), assigned to the adder by default, with the consent
 * tick. An admin adds a member from Members (phase B; phase O: its own
 * address): no way in, phone optional, nobody assigned unless chosen. As
 * soon as the phone is filled in, it says if that phone is already in the church.
 * @param {{ membership?: 'first_timer' | 'member' }} props
 */
export function NewPersonPage({ membership = 'first_timer' }) {
  const { me } = useSession();
  const { country_code: countryCode, timezone } = me.church;
  const kind = KINDS[membership];
  const navigate = useNavigate();
  const toast = useToast();
  const assignees = useAssignees();
  const createPerson = useCreatePerson();
  const phoneCheck = usePhoneCheck();
  const [today] = useState(() => todayIn(timezone));
  const [resolver] = useState(() =>
    zodResolver(personSchema(countryCode, { forCreate: true, today, member: membership === 'member' })),
  );
  const [formError, setFormError] = useState(null);
  const [matches, setMatches] = useState([]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm({
    resolver,
    defaultValues: {
      membership,
      source: '',
      first_name: '',
      last_name: '',
      phone: '',
      whatsapp: '',
      email: '',
      gender: '',
      birth_day: '',
      birth_month: '',
      address: '',
      area: '',
      city: '',
      state: '',
      landmark: '',
      reached_place: '',
      reached_on: today,
      member_since: today,
      // A member waits for nobody unless chosen; a first timer is the adder's by default.
      assigned_to_user_id: membership === 'member' ? '' : me.account.id,
      consent: false,
    },
  });
  const member = membership === 'member';

  const checkPhone = () => {
    const phone = getValues('phone');
    if (!isValidPhone(phone, countryCode)) {
      setMatches([]);
      return;
    }
    // A failed check (offline, too many) shows nothing: saving checks again.
    phoneCheck.mutate(toE164(phone, countryCode), { onSuccess: setMatches, onError: () => setMatches([]) });
  };

  const onSubmit = (values) => {
    setFormError(null);
    createPerson.mutate(personBody(values, countryCode), {
      onSuccess: (person) => {
        toast.success(kind.added);
        navigate(personPath(person));
      },
      onError: (error) => {
        if (!applyServerErrors(error, setError, PERSON_FIELDS)) setFormError(error);
      },
    });
  };

  const assigneeOptions = [
    ...(member ? [{ value: '', label: 'Nobody yet' }] : []),
    ...(assignees.data ?? [{ id: me.account.id, name: me.account.name }]).map((account) => ({
      value: account.id,
      label: account.id === me.account.id ? `Me (${account.name})` : account.name,
    })),
  ];

  return (
    <>
      <PageHeader
        title={kind.title}
        icon={Contact}
        back={kind.back}
        description={kind.description}
      />
      <Card>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <FormError error={formError} />
          <PersonFields
            form={{ register, control, errors }}
            assignees={assigneeOptions}
            chooseSource
            member={member}
            today={today}
            onPhoneBlur={checkPhone}
            phoneNotice={<PhoneMatchNotice matches={matches} member={member} />}
          />
          <CheckboxField control={control} name="consent" label="They agreed to be contacted" />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => navigate(kind.back.to)} disabled={createPerson.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createPerson.isPending}>
              {kind.button}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}

/** Adding a first timer (phase O): under First timers. */
export const NewFirstTimerPage = () => <NewPersonPage membership="first_timer" />;

/** Adding a member (phase O): admins, under Members. */
export const NewMemberPage = () => <NewPersonPage membership="member" />;
