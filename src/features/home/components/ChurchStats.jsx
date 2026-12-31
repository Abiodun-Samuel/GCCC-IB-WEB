import {
  CalendarClock,
  Church,
  HandHeart,
  LayoutGrid,
  Sprout,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { StatBand, StatBandSkeleton } from '@/components/ui/StatBand/StatBand';
import { StatTile } from '@/components/ui/StatTile/StatTile';
import { useNow } from '@/hooks/useNow';
import { useRetryThenFocus } from '@/hooks/useRetryThenFocus';
import { formatRelativeTime, plural } from '@/lib/format/format';
import { FIRST_TIMERS_PATH, MEMBERS_PATH } from '@/features/people';
import { useChurchSummary } from '../api/useChurchSummary';

const WEEK = 7 * 24 * 3600 * 1000;

/**
 * The counts on the home page of a church admin or Follow-up leader: first
 * timers being followed up and members (phase F), the members who can sign
 * in, who is waiting to join (the admin's), the Follow-up unit, those of it
 * who get new first timers (ADR 0022), and the church's overdue calls and
 * visits, linking to Calls and visits (round 3A), and for admins the units.
 * @param {{ isAdmin: boolean }} props
 */
export function ChurchStats({ isAdmin }) {
  const summary = useChurchSummary();
  const now = useNow();
  const { target, retry } = useRetryThenFocus(summary);

  if (summary.isPending) return <StatBandSkeleton count={isAdmin ? 8 : 6} />;
  if (summary.isError) {
    return (
      <Alert
        variant="error"
        title="We couldn’t load your numbers."
        action={
          <Button size="sm" variant="secondary" loading={summary.isFetching} onClick={retry}>
            Try again
          </Button>
        }
      />
    );
  }

  const { staff, join_requests: requests, follow_up: followUp, people, units } = summary.data;
  // When the numbers arrived on this device, so a phone clock that's off doesn't skew it.
  const arrived = new Date(summary.dataUpdatedAt).toISOString();
  const oldest = requests.oldest_requested_at;

  return (
    <StatBand
      ref={target}
      label="Your church’s numbers"
      caption={`As of ${formatRelativeTime(arrived, now)}`}
    >
      <StatTile
        icon={Sprout}
        tone="success"
        label="First timers"
        value={people.first_timers}
        hint="Being followed up"
        foot="Leaving out those whose follow-up has stopped"
        to={FIRST_TIMERS_PATH}
      />
      <StatTile
        icon={Church}
        label="Members"
        value={people.members}
        hint="Members of the church"
        foot="Not counting those marked moved away or similar"
        to={MEMBERS_PATH}
      />
      <StatTile
        icon={Users}
        label="Can sign in"
        value={staff.active}
        hint="Members who sign in to this app"
        foot={
          staff.invited > 0
            ? plural(staff.invited, 'invitation waiting', 'invitations waiting')
            : 'No invitations waiting'
        }
        to={`${MEMBERS_PATH}?account=active`}
      />
      {isAdmin && (
        <StatTile
          icon={UserPlus}
          tone="warning"
          label="Waiting for approval"
          value={requests.pending}
          hint="People who asked to join with your link"
          foot={oldest ? `Oldest asked ${formatRelativeTime(oldest, now)}` : 'No one is waiting'}
          footTone={oldest && now - Date.parse(oldest) > WEEK ? 'warning' : 'neutral'}
          to="/dashboard/join-requests"
        />
      )}
      <StatTile
        icon={UsersRound}
        tone="success"
        label="Follow-up unit"
        value={followUp.members}
        hint="Members who follow people up"
        foot={followUp.members > 0 ? 'Its leaders add its members' : 'Nobody is in it yet'}
        footTone={followUp.members > 0 ? 'neutral' : 'warning'}
        to="/dashboard/units"
      />
      <StatTile
        icon={HandHeart}
        tone="neutral"
        label="Receiving first timers"
        value={followUp.receiving}
        hint="Follow-up members who get new first timers"
        foot={`Out of ${plural(followUp.members, 'Follow-up member', 'Follow-up members')}`}
        to="/dashboard/units"
      />
      <StatTile
        icon={CalendarClock}
        tone={followUp.overdue_bookings > 0 ? 'warning' : 'neutral'}
        label="Overdue calls and visits"
        value={followUp.overdue_bookings}
        hint="Calls and visits due before today"
        foot={followUp.overdue_bookings > 0 ? 'See who has them in Calls and visits' : 'Everything is on time'}
        footTone={followUp.overdue_bookings > 0 ? 'warning' : 'neutral'}
        to="/dashboard/calls-and-visits"
      />
      {isAdmin && (
        <StatTile
          icon={LayoutGrid}
          label="Units"
          value={units}
          hint="Where the Glory Team serves"
          foot="Leaders add their members"
          to="/dashboard/units"
        />
      )}
    </StatBand>
  );
}
