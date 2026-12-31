import { Eye, Mail, PenLine } from 'lucide-react';
import { useSession } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { fillText } from '@/features/messages';
import { formatDateIn, formatDay } from '@/lib/format/format';
import { EMAIL_STATES, WHY_NONE, birthdayValues, personalOf } from '../utils/birthdays';

/** Who wrote it and when, or when it went. */
function emailFacts({ state, written_by: writtenBy, updated_at: updatedAt, sent_at: sentAt }, timeZone) {
  if (state === 'sent') return [`Sent ${formatDateIn(sentAt, timeZone)}`, writtenBy && `by ${writtenBy.name}`].filter(Boolean).join(', written ');
  return `${writtenBy ? `Written by ${writtenBy.name}` : 'Written'}, ${formatDateIn(updatedAt, timeZone)}`;
}

/** What this row's own birthday gets, under a personal email for their next one. */
const thisBirthday = (row) => (row.email === null ? `This birthday: none, ${WHY_NONE[row.why] ?? row.why}` : 'This birthday: general');

/**
 * The email a birthday gets: a personal one shown for itself (how it
 * stands, its subject filled in for them, who wrote it and when, and View),
 * General, or none and why. One waiting for their next birthday instead of
 * this one shows too, with its day (ADR 0061).
 * @param {{ row: object, onView: () => void }} props a row of the Birthdays lists (OpenAPI Birthday)
 */
export function EmailCell({ row, onView }) {
  const { me } = useSession();
  const { person, next_personal: next } = row;
  const personal = personalOf(row);
  const none = row.email === null && <span className="text-ink-muted">None: {WHY_NONE[row.why] ?? row.why}</span>;

  if (personal) {
    const state = EMAIL_STATES[personal.state];
    return (
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-1.5">
            <Badge tone="brand" size="xs" icon={PenLine}>
              Personal
            </Badge>
            <Badge tone={state.tone} size="xs">
              {state.label}
            </Badge>
          </span>
          <span className="max-w-56 truncate font-medium">{fillText(personal.subject, birthdayValues(me.church, person))}</span>
          {next && <span className="text-caption text-ink">{`For their next birthday, ${formatDay(next.date)}`}</span>}
          <span className="text-caption text-ink-muted">{emailFacts(personal, me.church.timezone)}</span>
          {next && <span className="text-caption text-ink-muted">{thisBirthday(row)}</span>}
          {/* It can't go as things are (no email address, say): one that didn't go says so by its badge. */}
          {!next && personal.state === 'waiting' && none && <span className="text-caption">{none}</span>}
        </div>
        <Button variant="ghost" size="xs" onClick={onView} aria-label={`View the email for ${person.name}`}>
          <Eye className="size-4" aria-hidden="true" />
          View
        </Button>
      </div>
    );
  }
  return (
    none || (
      <Badge size="xs" icon={Mail}>
        General
      </Badge>
    )
  );
}
