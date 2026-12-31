import { Footprints, MessageCircle, Phone } from 'lucide-react';
import { useSession } from '@/app/session';
import { buttonClasses } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Panel } from '@/components/ui/Panel/Panel';
import { ProgressBar } from '@/components/ui/ProgressBar/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useStatusWords } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { formatChurchDay, todayIn } from '@/lib/format/format';
import { whatsAppUrl } from '@/lib/format/phoneLinks';
import { useMyJourney } from '../api/useMyHome';

/** The panel's shape while it loads: the status, the visits, the follow-up person. */
function JourneySkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div data-skeleton-journey="" className="flex flex-col gap-1.5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </div>
      <div data-skeleton-journey="" className="flex flex-col gap-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-1.5 w-full" />
      </div>
      <div data-skeleton-journey="" className="flex flex-col gap-2 border-t border-line pt-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-5 w-32" />
        <div className="flex flex-wrap gap-2">
          <Skeleton control="md" className="w-24" />
          <Skeleton control="md" className="w-32" />
        </div>
      </div>
    </div>
  );
}

/**
 * Their two-week visit, in words, or nothing before their first visit. A
 * day already gone is never promised (final review): "soon" instead.
 * @param {{ visited: boolean, visit_due_on: string | null }} journey
 * @param {string} today the church's date, 'YYYY-MM-DD'
 */
function visitWords(journey, today) {
  if (journey.visited) return 'You’ve had your two-week visit.';
  if (!journey.visit_due_on) return null;
  return journey.visit_due_on < today
    ? 'Someone will visit you soon.'
    : `Someone will visit you by ${formatChurchDay(journey.visit_due_on)}.`;
}

/**
 * Who follows them up, with Call and WhatsApp (owner, 2026-12-10), or that
 * someone will be in touch.
 * @param {{ followUp: { name: string, first_name: string | null, phone: string | null, whatsapp: string | null } | null }} props
 */
function FollowUpPerson({ followUp }) {
  if (!followUp)
    return <p className="text-ui text-ink-muted">Someone from the church will be in touch soon.</p>;
  const first = followUp.first_name || followUp.name;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-ui font-semibold text-ink wrap-break-word">{followUp.name}</p>
      <div className="flex flex-wrap gap-2">
        {followUp.phone && (
          <a
            href={`tel:${followUp.phone}`}
            aria-label={`Call ${first}`}
            className={buttonClasses('secondary', 'sm')}
          >
            <Phone className="size-4" aria-hidden="true" />
            Call
          </a>
        )}
        {followUp.whatsapp && (
          <a
            href={whatsAppUrl(followUp.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${first}`}
            className={buttonClasses('secondary', 'sm')}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * A first timer's journey on Home (phase F, spec 12): where they are, their
 * visits towards becoming a member, their two-week visit, and who follows
 * them up.
 */
export function JourneyPanel() {
  const { me } = useSession();
  const journey = useMyJourney();
  const words = useStatusWords();

  let body;
  if (journey.isPending) body = <JourneySkeleton />;
  else if (couldNotLoad(journey))
    body = <ErrorState error={journey.error} onRetry={() => journey.refetch()} />;
  else {
    const { data } = journey;
    const visit = visitWords(data, todayIn(me.church.timezone));
    body = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-section font-semibold text-ink">
            {words.journey(data.journey_status)}
          </p>
          {visit && <p className="text-ui text-ink-muted">{visit}</p>}
        </div>
        <ProgressBar
          label={`${data.visits} of ${data.visits_to_member} visits`}
          value={Math.min(data.visits, data.visits_to_member)}
          max={data.visits_to_member}
        />
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <h3 className="text-caption font-medium text-ink-muted">Your follow-up person</h3>
          <FollowUpPerson followUp={data.follow_up} />
        </div>
      </div>
    );
  }

  return (
    <Panel
      icon={Footprints}
      title="Your journey"
      description="Your fifth visit makes you a member of the church."
    >
      {body}
    </Panel>
  );
}
