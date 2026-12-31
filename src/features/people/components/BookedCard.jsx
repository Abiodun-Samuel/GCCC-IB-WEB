import { CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { IconBadge } from '@/components/ui/IconBadge/IconBadge';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { formatShortDateTime } from '@/lib/format/format';
import { usePersonBookings } from '../api/useActivities';
import { ACTIVITY_KIND_LABELS } from '../utils/activities';
import { BOOKING_KIND_ICONS, isOverdue, namesOf } from '../utils/bookings';
import { BookDialog } from './BookDialog';
import { CancelBookingDialog } from './CancelBookingDialog';
import { MoveBookingDialog } from './MoveBookingDialog';

const ROW = 'flex flex-col gap-2.5 border-t border-line pt-3 first:border-t-0 first:pt-0';
const ACTIONS = 'flex flex-wrap gap-2 pl-12';

/** One booking's shape while it loads: two lines beside its icon, over its three actions. */
function BookingRowSkeleton({ actions = true }) {
  return (
    <div data-skeleton-booking="" aria-hidden="true" className={ROW}>
      <div className="flex gap-3">
        <Skeleton className="size-9 shrink-0" />
        <div className="flex flex-1 flex-col gap-1.5 pt-0.5">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </div>
      {actions && (
        <div className={ACTIONS}>
          {['w-20', 'w-16', 'w-20'].map((width, index) => (
            <Skeleton key={index} data-skeleton-booking-action="" className={`h-8 ${width}`} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The Booked card while the person loads: its title and Book button, and one booking. */
export function BookedCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Panel icon={CalendarClock} title="Booked" aside={<Skeleton control="sm" className="w-16" />}>
        <BookingRowSkeleton />
      </Panel>
    </div>
  );
}

/** One open booking: the kind and when, who does it, and its actions. */
function BookingRow({ booking, timeZone, canEdit, onAction }) {
  const overdue = isOverdue(booking.due_at, timeZone);
  return (
    <li className={ROW}>
      <div className="flex gap-3">
        <IconBadge icon={BOOKING_KIND_ICONS[booking.kind]} tone={overdue ? 'warning' : 'primary'} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ui font-medium text-ink">
            {`${ACTIVITY_KIND_LABELS[booking.kind]} on ${formatShortDateTime(booking.due_at, timeZone)}`}
            {overdue && (
              <Badge tone="warning" size="xs">
                Overdue
              </Badge>
            )}
          </p>
          {booking.users.length > 0 && (
            <p className="text-caption text-ink-muted">{`With ${namesOf(booking.users)}`}</p>
          )}
        </div>
      </div>
      {canEdit && (
        <div className={ACTIONS}>
          <Button size="sm" variant="secondary" onClick={() => onAction('record', booking)}>
            Record
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onAction('move', booking)}>
            Move
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onAction('cancel', booking)}>
            Cancel
          </Button>
        </div>
      )}
    </li>
  );
}

/**
 * The person's open calls and visits, soonest first (round 3A), each with
 * who does it, and Record, Move and Cancel for someone who may edit them;
 * Book adds one, unless their follow-up is stopped. Record hands the booking to the
 * record box (`onRecord`).
 * The person's page waits for the bookings' first answer, so the loading
 * shape shows only while they're tried again after failing to load.
 * @param {{ person: { id: string, assigned_to?: { id: string } | null, added_by?: { id: string } | null, stop_status?: string | null, can: { update: boolean } }, timeZone: string, onRecord: (booking: object) => void }} props
 */
export function BookedCard({ person, timeZone, onRecord }) {
  const bookings = usePersonBookings(person.id);
  // The open dialog: { action: 'book' | 'move' | 'cancel', booking? }.
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);
  const canEdit = person.can.update;
  const onAction = (action, booking) =>
    action === 'record' ? onRecord(booking) : setOpen({ action, booking });

  return (
    <Panel
      icon={CalendarClock}
      title="Booked"
      aside={
        canEdit &&
        !person.stop_status && (
          <Button size="sm" variant="secondary" onClick={() => setOpen({ action: 'book' })}>
            Book
          </Button>
        )
      }
    >
      {bookings.isPending ? (
        <BookingRowSkeleton actions={canEdit} />
      ) : couldNotLoad(bookings) ? (
        <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />
      ) : bookings.data.length === 0 ? (
        <p className="text-ui text-ink-muted">Nothing booked.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {bookings.data.map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              timeZone={timeZone}
              canEdit={canEdit}
              onAction={onAction}
            />
          ))}
        </ul>
      )}
      {open?.action === 'book' && <BookDialog person={person} timeZone={timeZone} onClose={close} />}
      {open?.action === 'move' && (
        <MoveBookingDialog booking={open.booking} person={person} timeZone={timeZone} onClose={close} />
      )}
      {open?.action === 'cancel' && (
        <CancelBookingDialog
          booking={open.booking}
          personId={person.id}
          timeZone={timeZone}
          onClose={close}
        />
      )}
    </Panel>
  );
}
