import { CalendarCheck } from 'lucide-react';
import { useId } from 'react';
import { useSession } from '@/app/session';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { IconBadge } from '@/components/ui/IconBadge/IconBadge';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { CHANNELS } from '@/features/messages';
import { ACTIVITY_KIND_LABELS, BOOKING_KIND_ICONS, bookingKindWord, personPath } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { clockIn, formatShortDateTime, formatShortDay } from '@/lib/format/format';
import { useToday } from '../api/useToday';

const ROW =
  'flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line py-2.5 first:border-t-0 first:pt-0';

/** "Thu 10 Dec" for the church's date ('YYYY-MM-DD'), read at midday UTC so no zone moves it. */
const dayOf = (date) => formatShortDay(`${date}T12:00:00Z`, 'UTC');

/** One booking: its icon, the person (a link), kind and when, and Record when it can be recorded. */
function TodayRow({ booking, when, canRecord, overdue }) {
  const { person } = booking;
  return (
    <li className={ROW}>
      <IconBadge icon={BOOKING_KIND_ICONS[booking.kind]} tone={overdue ? 'warning' : 'primary'} />
      <div className="flex min-w-48 flex-1 flex-col gap-0.5">
        <Link
          to={personPath(person)}
          className="self-start text-ui font-semibold wrap-break-word"
        >
          {person.name}
        </Link>
        <span className="text-caption text-ink-muted">{`${ACTIVITY_KIND_LABELS[booking.kind]}, ${when}`}</span>
      </div>
      {canRecord && (
        <Link
          to={`${personPath(person)}?booking=${booking.id}`}
          variant="button"
          buttonVariant="secondary"
          buttonSize="sm"
          aria-label={`Record the ${bookingKindWord(booking.kind)} with ${person.name}`}
        >
          Record
        </Link>
      )}
    </li>
  );
}

/**
 * A message the member is sending by hand (round C2): its channel, a link to
 * its checklist, how many are left and how it starts.
 */
function ToSendRow({ message }) {
  const channel = CHANNELS[message.channel];
  return (
    <li className={ROW}>
      <IconBadge icon={channel.icon} tone="primary" />
      <div className="flex min-w-48 flex-1 flex-col gap-0.5">
        <Link
          to={`/dashboard/messages/${message.id}`}
          className="self-start text-ui font-semibold wrap-break-word"
        >
          {message.purpose === 'birthday' ? `Birthday ${channel.phrase}` : channel.message}
        </Link>
        <span className="text-caption text-ink-muted">{`${message.to_send} still to send`}</span>
        <span className="text-caption text-ink-muted wrap-break-word">{message.excerpt}</span>
      </div>
    </li>
  );
}

/** A titled list: "Overdue (2)". */
function Group({ title, count, children }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <h3 id={id} className="text-caption font-semibold text-ink-muted">{`${title} (${count})`}</h3>
      <ul aria-labelledby={id} className="flex flex-col">
        {children}
      </ul>
    </div>
  );
}

/** While it loads: a group's heading over two rows, as the loaded list. */
function TodaySkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <Skeleton data-skeleton-today-heading="" className="h-3.5 w-24" />
      <div className="flex flex-col">
        {[0, 1].map((row) => (
          <div key={row} data-skeleton-today-row="" className={ROW}>
            <Skeleton className="size-9 shrink-0" />
            <div className="flex min-w-48 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3.5 w-28" />
            </div>
            <Skeleton className="h-8 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Today, at the top of Home for those who work with people (round 3A): their
 * own overdue bookings, today's (whatever the time) and tomorrow's visits,
 * by the church's date. Record opens the person's page with the record box
 * set to that booking. Messages they're sending by WhatsApp stay
 * here until each one is ticked off (round C2).
 */
export function TodayPanel() {
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const today = useToday();
  const data = today.data;

  let content;
  if (today.isPending) content = <TodaySkeleton />;
  else if (couldNotLoad(today)) content = <ErrorState error={today.error} onRetry={() => today.refetch()} />;
  else {
    content = (
      <div className="flex flex-col gap-5">
        {data.overdue.length > 0 && (
          <Group title="Overdue" count={data.overdue.length}>
            {data.overdue.map((booking) => (
              <TodayRow
                key={booking.id}
                booking={booking}
                when={formatShortDateTime(booking.due_at, timeZone)}
                canRecord
                overdue
              />
            ))}
          </Group>
        )}
        {data.today.length > 0 ? (
          <Group title="Today" count={data.today.length}>
            {data.today.map((booking) => (
              <TodayRow
                key={booking.id}
                booking={booking}
                when={clockIn(booking.due_at, timeZone)}
                canRecord
              />
            ))}
          </Group>
        ) : (
          <p className="text-ui text-ink-muted">Nothing booked for today.</p>
        )}
        {data.to_send.length > 0 && (
          <Group title="To send by hand" count={data.to_send.length}>
            {data.to_send.map((message) => (
              <ToSendRow key={message.id} message={message} />
            ))}
          </Group>
        )}
        {data.tomorrow_visits.length > 0 && (
          // A heads-up: there's nothing to record before it happens.
          <Group title="Tomorrow’s visits" count={data.tomorrow_visits.length}>
            {data.tomorrow_visits.map((booking) => (
              <TodayRow
                key={booking.id}
                booking={booking}
                when={formatShortDateTime(booking.due_at, timeZone)}
              />
            ))}
          </Group>
        )}
      </div>
    );
  }

  return (
    <Panel
      icon={CalendarCheck}
      title="Today"
      aside={
        data ? (
          <span className="text-ui text-ink-muted">{dayOf(data.date)}</span>
        ) : (
          <Skeleton className="h-4 w-20" />
        )
      }
    >
      {content}
    </Panel>
  );
}
