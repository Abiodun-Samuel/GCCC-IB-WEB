import { Alert } from '@/components/ui/Alert/Alert';
import { Link } from '@/components/ui/Link/Link';
import { formatDay } from '@/lib/format/format';
import { useStatusWords } from '../api/useFollowUpStatuses';
import { matchSentence } from '../utils/phoneMatch';
import { personPath } from '../utils/paths';

/** A link to someone's page, only when the viewer may see them. */
const pageLink = (match) =>
  match.person_id && (
    <Link to={personPath({ id: match.person_id, membership: match.membership })} className="text-caption">
      Open their page
    </Link>
  );

/**
 * What the phone check found (people core spec 7.2). For a first timer: who
 * added this phone and when, or that the person declined follow-up (saving
 * is refused). For a member (phase B): everyone who also uses it, and that they
 * can still be added. Nothing at all when the phone is new.
 * @param {{
 *   matches: { membership?: string, added_by: string | null, added_on: string, declined_on: string | null, person_id: string | null }[],
 *   member?: boolean,
 * }} props `member`: the person being added is a member, who may share a phone
 */
export function PhoneMatchNotice({ matches, member = false }) {
  const words = useStatusWords();
  if (!matches?.length) return null;

  if (member) {
    return (
      <Alert variant="info" title="Also used by someone in your church">
        <ul className="flex flex-col gap-1">
          {matches.map((match, index) => (
            // The API's order (oldest first) never changes while shown.
            <li key={index} className="flex flex-wrap gap-x-2">
              <span>{matchSentence(match, words)}</span>
              {pageLink(match)}
            </li>
          ))}
        </ul>
        <span className="mt-1 block">Members can share a phone, so you can still add them.</span>
      </Alert>
    );
  }

  const [match] = matches;
  if (match.declined_on) {
    return (
      <Alert variant="warning" title={words.stop('declined_follow_up')}>
        <span className="block">This person declined follow-up on {formatDay(match.declined_on)}.</span>
        <span className="block">
          A Follow-up leader can resume their follow-up if they agree to be contacted again.
        </span>
      </Alert>
    );
  }

  return (
    <Alert variant="info" title="Already in your church" action={pageLink(match)}>
      {matchSentence(match, words)}
    </Alert>
  );
}
