import { useSession } from '@/app/session';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { Modal } from '@/components/ui/Modal/Modal';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { MessagePreview, MessagePreviewSkeleton } from '@/features/messages';
import { couldNotLoad } from '@/lib/api/queries';
import { firstNameOf, formatChurchDate, formatDateTime } from '@/lib/format/format';
import { useBirthdayMessage } from '../api/useBirthdays';
import { birthdayEmailPath, birthdayValues } from '../utils/birthdays';

/** When it goes, went, or that it didn't. */
const standing = ({ state, sent_at: sentAt }, { next_birthday: next, send_time: sendTime }, timeZone) => {
  if (state === 'sent') return `Sent ${formatDateTime(sentAt, timeZone)}.`;
  if (state === 'not_sent') return 'It wasn’t sent. Change it and save to send it on their next birthday.';
  return `Goes on ${formatChurchDate(next)} at ${sendTime}.`;
};

/** The email itself, once it's here. */
function Email({ person, from }) {
  const { me } = useSession();
  const answer = useBirthdayMessage(person.id);

  if (couldNotLoad(answer)) return <ErrorState error={answer.error} onRetry={() => answer.refetch()} />;
  if (answer.isPending)
    return (
      <>
        <Skeleton className="h-5 w-64 max-w-full" />
        <MessagePreviewSkeleton />
      </>
    );
  const { data: email, meta } = answer.data;
  // Someone else took it back since the list was read.
  if (!email) return <p className="text-ui text-ink-muted">Their personal email was deleted.</p>;

  return (
    <>
      <p className="text-ui text-ink-muted">{standing(email, meta, me.church.timezone)}</p>
      <MessagePreview
        firstName={firstNameOf(person)}
        values={birthdayValues(me.church, person)}
        subject={email.subject}
        bodyHtml={email.body_html}
      />
      {email.state !== 'sent' && (
        <Link to={birthdayEmailPath(person)} state={{ from }} variant="button" buttonVariant="secondary" className="self-end">
          Change it
        </Link>
      )}
    </>
  );
}

/**
 * A personal birthday email as they'll get it, or got it, and when; one that
 * hasn't gone leads to changing it.
 * @param {{ person: { id: string, name: string } | null, from: string, onClose: () => void }} props
 *   `person` whose email to show, null for none; `from` the list's address, where its page leads back to
 */
export function ViewEmailDialog({ person, from, onClose }) {
  return (
    <Modal title={person ? `${person.name}’s birthday email` : ''} isOpen={person !== null} onOpenChange={(open) => !open && onClose()}>
      <div className="flex flex-col gap-4">{person && <Email person={person} from={from} />}</div>
    </Modal>
  );
}
