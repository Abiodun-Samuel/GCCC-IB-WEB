import { ArrowRight, ListChecks } from 'lucide-react';
import { Link } from 'react-router';
import { Panel } from '@/components/ui/Panel/Panel';
import { FIRST_TIMERS_PATH, MEMBERSHIP_LABELS, personPath, usePeople, useStatusWords } from '@/features/people';
import { formatChurchDay, plural } from '@/lib/format/format';

const LATEST = 5;
const LINK_ON_FEATURE =
  'rounded-control font-semibold text-primary-300 hover:text-on-feature focus-visible:outline-2 focus-visible:outline-focus';

const MINE = { membership: 'first_timer', assignedTo: 'me', status: 'open' };

/**
 * A member's follow-up list on Home (people core spec 7.9), in the dark
 * panel: how many open first timers are assigned to them, how many of
 * theirs are not welcomed yet (2E, ADR 0023), the five most recently
 * assigned with where each is on the journey and their two-week visit
 * (phase F), and "See all" for the rest on First timers (phase O; the
 * members they follow up are on Members).
 */
export function AssignedPeoplePanel() {
  const people = usePeople({ ...MINE, sort: '-assigned_at', perPage: LATEST });
  const notWelcomed = usePeople({ ...MINE, welcome: 'waiting', perPage: 1 });
  const words = useStatusWords();
  const waiting = notWelcomed.data?.meta.total ?? 0;

  return (
    <Panel
      tone="feature"
      icon={ListChecks}
      title="Your follow-up list"
      aside={
        <Link
          to={`${FIRST_TIMERS_PATH}?assigned_to=me`}
          className={`inline-flex items-center gap-1.5 text-ui ${LINK_ON_FEATURE}`}
        >
          See all
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      }
    >
      {people.isPending ? (
        // The loaded shape: the count line over a short list, each name over its status (phase F).
        <div aria-hidden="true" className="flex flex-col gap-2.5">
          <span className="h-4 w-44 animate-pulse rounded-control bg-on-feature/10" />
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} data-skeleton-person="" className="flex flex-col gap-1">
              <span className="h-4 w-36 animate-pulse rounded-control bg-on-feature/10" />
              <span className="h-3 w-28 animate-pulse rounded-control bg-on-feature/10" />
            </div>
          ))}
        </div>
      ) : people.isError ? (
        <p className="text-ui text-on-feature-muted">We couldn’t load your list. Open First timers to see it.</p>
      ) : people.data.meta.total === 0 ? (
        <p className="text-ui text-on-feature-muted">
          No first timers are assigned to you yet. Those you add or are given show here.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-ui font-semibold">
            {plural(people.data.meta.total, 'first timer', 'first timers')} assigned to you
          </p>
          {waiting > 0 && (
            <Link
              to={`${FIRST_TIMERS_PATH}?assigned_to=me&welcome=waiting`}
              className={`text-ui wrap-break-word ${LINK_ON_FEATURE}`}
            >
              {waiting} not welcomed yet
            </Link>
          )}
          <ul className="flex flex-col gap-2">
            {people.data.data.map((person) => (
              <li key={person.id} className="flex flex-col">
                <Link
                  to={personPath(person)}
                  className={`self-start text-ui wrap-break-word ${LINK_ON_FEATURE}`}
                >
                  {person.name}
                </Link>
                <span className="text-caption text-on-feature-muted">
                  {[
                    person.journey_status ? words.journey(person.journey_status) : MEMBERSHIP_LABELS.first_timer,
                    person.visit_due_on ? `Visit due ${formatChurchDay(person.visit_due_on)}` : null,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
