import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { TextAreaField, TextField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '@/components/ui/FormField/FieldErrorText';
import { Modal } from '@/components/ui/Modal/Modal';
import { RecipientChips } from '@/components/ui/RecipientChips/RecipientChips';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { applyServerErrors } from '@/lib/forms/forms';
import { usePeopleToMessage, useStartConversation } from '../api/useInbox';
import { bodyRule, MOST_OTHERS, TITLE_MAX } from '../utils/messageSchema';

const FIELDS = ['user_ids', 'title', 'body'];
const PERSON_ROW = 'flex items-center gap-3 py-2';

const schema = z.object({
  user_ids: z
    .array(z.object({ id: z.string(), name: z.string() }))
    .min(1, 'Choose who to message.')
    .max(MOST_OTHERS, `A conversation can have up to ${MOST_OTHERS + 1} people.`),
  title: z.string().trim().max(TITLE_MAX, `Use ${TITLE_MAX} characters or fewer.`),
  body: bodyRule,
});

/** People found by name, each with an Add button; those already chosen are left out. */
function PeopleFound({ search, chosen, onAdd }) {
  const found = usePeopleToMessage(search);

  if (found.isPending) {
    return (
      <div aria-hidden="true" className="flex flex-col divide-y divide-line">
        {[0, 1, 2].map((row) => (
          <div key={row} className={PERSON_ROW}>
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-32" />
            <Skeleton control="sm" className="ml-auto w-14" />
          </div>
        ))}
      </div>
    );
  }
  if (couldNotLoad(found)) return <ErrorState error={found.error} onRetry={() => found.refetch()} />;

  const people = found.data.filter((person) => !chosen.some((each) => each.id === person.id));
  if (people.length === 0) {
    return <p className="text-ui text-ink-muted">{found.data.length === 0 ? 'No one found.' : 'Everyone found is already chosen.'}</p>;
  }

  return (
    <ul aria-label="People found" className="flex max-h-52 flex-col divide-y divide-line overflow-y-auto">
      {people.map((person) => (
        <li key={person.id} className={PERSON_ROW}>
          <Avatar name={person.name} src={person.avatar_url} size="xs" />
          <span className="min-w-0 flex-1 text-ui break-words text-ink">{person.name}</span>
          <Button variant="secondary" size="xs" onClick={() => onAdd(person)} aria-label={`Add ${person.name}`}>
            Add
          </Button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Starts a conversation (phase M) with one person, or a group of up to 20
 * that may have a name, and its first message, then opens it. Writing to
 * one person again goes on with the conversation you already have. Mount it
 * only while it's open.
 * @param {{ onClose: () => void }} props
 */
export function NewConversationDialog({ onClose }) {
  const navigate = useNavigate();
  const start = useStartConversation();
  const [search, setSearch] = useState('');
  const [formError, setFormError] = useState(null);
  const formId = useId();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { user_ids: [], title: '', body: '' } });
  const { errors, isSubmitted } = form.formState;
  const people = useWatch({ control: form.control, name: 'user_ids' });
  const isGroup = people.length > 1;

  const choose = (chosen) => form.setValue('user_ids', chosen, { shouldValidate: isSubmitted });

  const onSubmit = ({ user_ids: chosen, title, body }) => {
    setFormError(null);
    start.mutate(
      // The name is a group's: one written before the group came down to one person isn't sent.
      { user_ids: chosen.map((person) => person.id), title: (isGroup && title) || null, body },
      {
        onSuccess: (conversation) => {
          onClose();
          navigate(`/dashboard/inbox/${conversation.id}`);
        },
        onError: (error) => {
          if (!applyServerErrors(error, form.setError, FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title="New message" isOpen onOpenChange={(isOpen) => !isOpen && onClose()}>
      {/* The search is a form of its own, so the message's form starts after it. */}
      <div className="flex flex-col gap-5">
        <FormError error={formError} />
        {people.length > 0 && (
          <RecipientChips
            recipients={people}
            onRemove={(id) => choose(people.filter((person) => person.id !== id))}
          />
        )}
        <div className="flex flex-col gap-2">
          <div role="search" aria-label="Find someone">
            <SearchInput label="Find someone" placeholder="Name" onSearch={setSearch} />
          </div>
          {errors.user_ids && (
            <p role="alert" className={FIELD_ERROR_CLASSES}>
              <FieldErrorText>{errors.user_ids.message}</FieldErrorText>
            </p>
          )}
          <PeopleFound
            search={search}
            chosen={people}
            onAdd={(person) => choose([...people, { id: person.id, name: person.name }])}
          />
        </div>
        <form id={formId} noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
          {isGroup && (
            <TextField
              label="Group name"
              optional
              maxLength={TITLE_MAX}
              error={errors.title?.message}
              registration={form.register('title')}
            />
          )}
          <TextAreaField label="Message" rows={4} error={errors.body?.message} registration={form.register('body')} />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={start.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={start.isPending}>
              Send
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
