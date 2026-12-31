import { Contact, House, IdCard } from 'lucide-react';
import { useCallback, useRef } from 'react';
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router';
import { useSession } from '@/app/session';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { InfoCardSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { usePersonBookings } from '../api/useActivities';
import { usePerson } from '../api/usePeople';
import { useWelcome } from '../api/useWelcome';
import { BookedCard, BookedCardSkeleton } from '../components/BookedCard';
import { JourneyCard, JourneyCardSkeleton } from '../components/JourneyCard';
import { SignInCard, UnitsCard, UnitsCardSkeleton } from '../components/MemberCards';
import { RecordBox } from '../components/RecordBox';
import { FirstTimerAnswersCard } from '../components/FirstTimerAnswersCard';
import { PersonBanner, PersonBannerSkeleton } from '../components/PersonBanner';
import { AboutCard, AddressCard, ContactCard } from '../components/PersonCards';
import { PersonTimeline, PersonTimelineSkeleton } from '../components/PersonTimeline';
import { VisitsCard, VisitsCardSkeleton } from '../components/VisitsCard';
import { WelcomeCard } from '../components/WelcomeCard';
import { FIRST_TIMERS_PATH, isListOf, listPathOf, MEMBERS_PATH } from '../utils/paths';

/** The banner, the welcome and the journey stacked, then the cards beside the timeline. */
const PAGE = 'flex flex-col gap-6';
/** From 1280px: the facts in a third of the width, the timeline in the rest. */
const LAYOUT = 'grid items-start gap-6 xl:grid-cols-12';
const SIDE = 'flex flex-col gap-6 xl:col-span-4';
const MAIN = 'xl:col-span-8';

/**
 * The page while it loads: the way back, the banner with its h1 ("Person",
 * the name isn't known yet), a first timer's Journey, then About, Booked,
 * visits or units, contact and address beside the timeline with its record box.
 * @param {{ back: { to: string, label: string }, list: string }} props
 */
function PersonPageSkeleton({ back, list }) {
  const member = list === MEMBERS_PATH;
  return (
    <div className={PAGE}>
      <PersonBannerSkeleton list={list} back={back} />
      {!member && <JourneyCardSkeleton />}
      <div className={LAYOUT}>
        <div className={SIDE}>
          {/* A first timer's four rows (Added by, Where reached, Date reached, Consent); a member's three. */}
          <InfoCardSkeleton icon={IdCard} title="About" variant="chip" rows={member ? 3 : 4} />
          <BookedCardSkeleton />
          {member ? <UnitsCardSkeleton /> : <VisitsCardSkeleton />}
          <InfoCardSkeleton icon={Contact} title="Contact" variant="chip" rows={3} />
          <InfoCardSkeleton icon={House} title="Address" variant="chip" rows={2} />
        </div>
        <div className={MAIN}>
          <PersonTimelineSkeleton />
        </div>
      </div>
    </div>
  );
}

/** Each list a person's page sits under (phase O), and its name on the back link. */
const LIST_NAMES = Object.freeze({ [FIRST_TIMERS_PATH]: 'First timers', [MEMBERS_PATH]: 'Members' });

/** The list an address is under: Members for /dashboard/members/…, First timers otherwise. */
const listOfAddress = (pathname) =>
  pathname.startsWith(`${MEMBERS_PATH}/`) ? MEMBERS_PATH : FIRST_TIMERS_PATH;

function PersonNotFound({ list }) {
  return (
    <NotFoundState
      icon={Contact}
      title="Person not found"
      description="They may have been deleted, or they aren’t shared with you."
      action={{ to: list, label: `Back to ${LIST_NAMES[list]}` }}
    />
  );
}

/**
 * One person (people core spec 7.4, 2C items 13, 17 and 18; design A, owner
 * 2026-12-22): the way back to their list, then the banner (their face, name,
 * where they are, the actions and four facts), their welcome and a first
 * timer's journey, then About, open bookings, contact details, address and
 * first-timer answers beside the timeline, with "Record what happened" at
 * its top (round 3A). `?booking=<id>` (the Today list, or Record on the
 * Booked card) sets the record box to that booking and brings it into view.
 * A first timer's page is under First timers, with their visits; a member's
 * under Members, with their units and, for those who see accounts, how they
 * sign in (phase O). Opened under the other list (an old link, or a fifth
 * visit just made them a member), the page moves to its own, keeping the query.
 * The welcome and the bookings load with the person, and the page appears
 * once all three have answered: they sit above the record box on a phone,
 * so a card that grew after the page appeared would move it under a finger.
 * The timeline loads on its own, below the record box.
 */
export function PersonPage() {
  const { id } = useParams();
  const { me } = useSession();
  const { pathname, search, state } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const person = usePerson(id);
  // Asked for alongside the person, not after: the page waits for the slowest of the three.
  const welcome = useWelcome(id);
  const bookings = usePersonBookings(id);
  const recordInput = useRef(null);
  const presetBookingId = searchParams.get('booking');
  // The URL keeps the list the person came from (the back link) as its state.
  const setBookingParam = useCallback(
    (bookingId) =>
      setSearchParams(bookingId ? { booking: bookingId } : {}, {
        replace: true,
        state,
        preventScrollReset: true,
      }),
    [setSearchParams, state],
  );
  const recordWhatHappened = useCallback(() => {
    recordInput.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    recordInput.current?.focus({ preventScroll: true });
  }, []);
  // The record box took the booking: drop it from the URL and show the box.
  const presetUsed = useCallback(() => {
    setBookingParam(null);
    recordWhatHappened();
  }, [setBookingParam, recordWhatHappened]);
  // Back to their list as it was left (filters, page), or to the list itself.
  const list = person.data ? listPathOf(person.data) : listOfAddress(pathname);
  const back = { to: isListOf(list, state?.from) ? state.from : list, label: LIST_NAMES[list] };

  if (isApiError(person.error) && person.error.status === 404) return <PersonNotFound list={list} />;
  if (couldNotLoad(person)) return <ErrorState error={person.error} onRetry={() => person.refetch()} />;
  // Answered once, with an error too: asked again (Try again), a query is pending once more, and
  // the cards show that themselves rather than the page going back to its skeleton.
  if (person.isPending || !welcome.isFetched || !bookings.isFetched)
    return <PersonPageSkeleton back={back} list={list} />;

  const data = person.data;
  const { country_code: countryCode, timezone: timeZone } = me.church;
  const ownPath = `${list}/${data.id}`;
  if (pathname !== ownPath) return <Navigate to={`${ownPath}${search}`} state={state} replace />;
  const member = data.membership === 'member';

  return (
    <div className={PAGE}>
      <PersonBanner
        person={data}
        timeZone={timeZone}
        countryCode={countryCode}
        onRecord={recordWhatHappened}
        back={back}
      />
      {/* A first timer from before the welcome has no status, and isn't offered it (2E, ADR 0023). */}
      {data.welcome_status && <WelcomeCard person={data} timeZone={timeZone} />}
      <JourneyCard person={data} timeZone={timeZone} />
      <div className={LAYOUT}>
        <div className={SIDE}>
          <AboutCard person={data} timeZone={timeZone} />
          <BookedCard person={data} timeZone={timeZone} onRecord={(booking) => setBookingParam(booking.id)} />
          {member ? <UnitsCard person={data} /> : <VisitsCard person={data} />}
          {member && data.account && <SignInCard person={data} timeZone={timeZone} />}
          <ContactCard person={data} countryCode={countryCode} timeZone={timeZone} />
          <AddressCard person={data} />
          {data.first_timer && <FirstTimerAnswersCard answers={data.first_timer} />}
        </div>
        <div className={MAIN}>
          <PersonTimeline personId={data.id} timeZone={timeZone}>
            {data.can.update && (
              <RecordBox
                person={data}
                timeZone={timeZone}
                inputRef={recordInput}
                presetBookingId={presetBookingId}
                onPresetUsed={presetUsed}
              />
            )}
          </PersonTimeline>
        </div>
      </div>
    </div>
  );
}
