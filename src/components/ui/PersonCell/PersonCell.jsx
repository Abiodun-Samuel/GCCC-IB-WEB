import { Avatar } from '../Avatar/Avatar';
import { Link } from '../Link/Link';

/**
 * A person in a table cell: their avatar, their name (a link when `to` is
 * given) and their email under it. In a column that wraps, long emails break rather than widen the table.
 * A list holds many photos, so each loads only near the screen (phase R).
 * @param {{ name: string, note?: string, email?: string | null, to?: string, state?: object, avatarUrl?: string | null }} props
 *   `note`: a word after the name that isn't part of it ("(you)"), left out of the initials (for a name that isn't a link);
 *   `avatarUrl`: their photo, if any; `state`: the link's history state (say, the list to go back to).
 */
export function PersonCell({ name, note, email, to, state, avatarUrl = null }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Avatar name={name} src={avatarUrl} size="xs" loading="lazy" />
      <span className="flex min-w-0 flex-col">
        {to ? (
          <Link to={to} state={state} className="font-semibold">
            {name}
          </Link>
        ) : (
          <span className="font-semibold text-ink">{[name, note].filter(Boolean).join(' ')}</span>
        )}
        {email && <span className="text-caption font-normal text-ink-muted [overflow-wrap:anywhere]">{email}</span>}
      </span>
    </span>
  );
}
