import { BadgeCheck, Cake, CalendarPlus, KeyRound, Route, UserRoundCheck, UsersRound } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { PageBanner, PageBannerSkeleton } from '@/components/ui/PageBanner/PageBanner';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';
import { clockIn, formatBirthday, formatDateIn, formatDay } from '@/lib/format/format';
import { SOURCE_LABELS } from '../utils/labels';
import { MEMBERS_PATH } from '../utils/paths';
import { MemberBadge } from './MemberBadge';
import { ACTION_TILE, ACTION_WIDE, PersonActionBar } from './PersonActionBar';
import { PersonPhoto } from './PersonPhoto';
import { StatusBadge } from './StatusBadge';

const FOLLOWER = { key: 'follower', icon: UserRoundCheck, term: 'Follows them up' };
const BIRTHDAY = { key: 'birthday', icon: Cake, term: 'Birthday' };

/** The four facts in a person's banner (design A), shared by the banner and its skeleton. */
export const FACTS = Object.freeze({
  first_timer: [
    FOLLOWER,
    { key: 'source', icon: Route, term: 'How they came in' },
    { key: 'added', icon: CalendarPlus, term: 'Added on' },
    BIRTHDAY,
  ],
  member: [
    FOLLOWER,
    { key: 'member_since', icon: BadgeCheck, term: 'Member since' },
    { key: 'units', icon: UsersRound, term: 'Units' },
    BIRTHDAY,
  ],
});

const KIND_WORDS = Object.freeze({ first_timer: 'First timer', member: 'Member' });

const notGiven = (text = 'Not given') => <span className="font-normal text-on-feature-muted">{text}</span>;

/** How they were greeted on their birthday today (round C2, spec 18.6), at the church's time. */
const GREETED_BY = Object.freeze({ email: 'email', whatsapp: 'WhatsApp' });

function greetingLine(greeting, timeZone) {
  const time = clockIn(greeting.sent_at, timeZone);
  if (greeting.automatic) return `Birthday email sent automatically at ${time}`;
  return `Greeted by ${GREETED_BY[greeting.channel] ?? 'message'} by ${greeting.by?.name ?? 'someone'} at ${time}`;
}

/** One fact's value, in words, or what wasn't given. */
function factValue(key, person, timeZone) {
  switch (key) {
    case 'follower':
      return person.assigned_to?.name ?? notGiven('Nobody yet');
    case 'source':
      return SOURCE_LABELS[person.source] ?? person.source;
    case 'added':
      return formatDateIn(person.created_at, timeZone);
    case 'member_since':
      return person.member_since ? formatDay(person.member_since) : notGiven();
    case 'units':
      return person.units?.length
        ? person.units.map((unit) => unit.name).join(', ')
        : notGiven('Not in a unit yet');
    default:
      return (
        <>
          {person.birthday ? formatBirthday(person.birthday) : notGiven()}
          {person.birthday_greeting && (
            <span className="block text-caption font-normal text-on-feature-muted">
              {greetingLine(person.birthday_greeting, timeZone)}
            </span>
          )}
        </>
      );
  }
}

/** Where they are, in labels: Member or Glory Team (and New member), else their journey; a stop; Can sign in. */
function StatusChips({ person }) {
  const member = person.membership === 'member';
  return (
    <>
      {member && <MemberBadge gloryTeam={person.glory_team} newMember={person.new_member} size="md" />}
      {(!member || person.stop_status) && (
        <StatusBadge
          journeyStatus={member ? null : person.journey_status}
          stopStatus={person.stop_status}
          size="md"
        />
      )}
      {person.has_account && (
        <Badge tone="success" icon={KeyRound} size="md">
          Can sign in
        </Badge>
      )}
    </>
  );
}

/**
 * The top of a person's page (design A, owner 2026-12-22), a PageBanner:
 * the way back to their list, their face, their name (the page's h1), First
 * timer or Member, where they are, the actions, and four facts.
 * @param {{ person: object, timeZone: string, countryCode: string, onRecord: () => void, back: { to: string, label: string, state?: object } }} props
 */
export function PersonBanner({ person, timeZone, countryCode, onRecord, back }) {
  const kind = person.membership === 'member' ? 'member' : 'first_timer';

  return (
    <PageBanner
      title={person.name}
      subtitle={KIND_WORDS[kind]}
      media={<PersonPhoto person={person} timeZone={timeZone} />}
      labels={<StatusChips person={person} />}
      actions={
        <PersonActionBar person={person} countryCode={countryCode} timeZone={timeZone} onRecord={onRecord} />
      }
      facts={FACTS[kind].map((fact) => ({ ...fact, value: factValue(fact.key, person, timeZone) }))}
      back={back}
    />
  );
}

// A phone's tile is taller than the button (icon over words): its height wins over the control's.
const tile = (width) => cn(width, ACTION_TILE, 'max-md:min-h-15.5');

/**
 * The banner while the person loads: its h1 ("Person", until the name is
 * known), the face, the kind and the facts' terms (known from the list it's
 * under), and placeholders for the labels, the six actions (Record what
 * happened, WhatsApp, Call, Message, Edit, More) and the facts.
 * @param {{ list: string, back: { to: string, label: string, state?: object } }} props `list`: the list the page is under
 */
export function PersonBannerSkeleton({ list, back }) {
  const kind = list === MEMBERS_PATH ? 'member' : 'first_timer';

  return (
    <PageBannerSkeleton
      title="Person"
      subtitle={KIND_WORDS[kind]}
      media={
        <div data-skeleton-photo="">
          <Skeleton className="size-24 shrink-0 rounded-full bg-on-feature/10" />
        </div>
      }
      labels={2}
      actions={[
        cn('w-52', ACTION_WIDE),
        tile('w-32'),
        tile('w-20'),
        tile('w-28'),
        tile('w-20'),
        tile('w-24'),
      ]}
      facts={FACTS[kind]}
      back={back}
    />
  );
}
