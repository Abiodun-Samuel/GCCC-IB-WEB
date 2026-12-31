import { CalendarDays, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useId } from 'react';
import { FeatureGlow } from '@/components/ui/FeatureGlow/FeatureGlow';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { TOUCH_HEIGHT } from '@/components/ui/controlSize';
import { toSection } from '@/features/homepage';
// The hook and the words alone, not the feature's index, which also carries its forms' parts.
import { useServiceTimes } from '@/features/services/api/useServiceTimes';
import { weeklyWhen } from '@/features/services/utils/services';
import { cn } from '@/lib/cn';
import { churchFacts } from '@/lib/format/churchFacts';

const LINK = cn(
  'inline-flex max-w-full items-center underline decoration-on-feature/40 underline-offset-4 transition-colors hover:decoration-on-feature',
  TOUCH_HEIGHT,
);
/** Phone, email, where it is and when it meets: what a church nearly always has. */
const USUAL_ROWS = 4;

const NewTab = () => <span className="sr-only">(opens in a new tab)</span>;

/** The rows while the church's details load: InfoRow's square, term and value. */
function RowsLoading() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {Array.from({ length: USUAL_ROWS }, (_, index) => (
        <div key={index} data-skeleton-row="" className="flex gap-3">
          <Skeleton className="size-8 shrink-0 rounded-inner opacity-20" />
          <div className="flex flex-1 flex-col gap-2 py-0.5">
            <Skeleton className="h-3 w-20 opacity-20" />
            <Skeleton className="h-4 w-full max-w-48 opacity-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The weekly services: each by name, then its day, time and whether it's online. */
function ServiceTimes({ times, labelledBy }) {
  return (
    <ul aria-labelledby={labelledBy} className="flex flex-col gap-2.5">
      {times.map((service) => (
        <li key={`${service.weekday}-${service.starts_at}-${service.name}`} className="flex flex-col">
          <span>{service.name}</span>
          <span className="font-normal text-on-feature-muted">{weeklyWhen(service)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Reaching the church without the form (ADR 0066): its phone, WhatsApp and
 * email from Church details, and when it meets each week, from Services. Only
 * what it has. Where it is, with the map, is the footer's: this takes them
 * down to it.
 * @param {{ home: ReturnType<typeof import('@/features/homepage').homeChurch> }} props
 */
export function ContactDetails({ home }) {
  const titleId = useId();
  const timesId = useId();
  const times = useServiceTimes().data ?? [];
  const { contacts, whatsApp } = churchFacts(home.church);
  const [phone, email] = ['phone', 'email'].map((kind) => contacts.find((contact) => contact.kind === kind));

  return (
    <section
      aria-labelledby={titleId}
      className="relative isolate flex min-w-0 flex-col gap-7 overflow-clip rounded-control bg-feature p-5 text-on-feature sm:p-8"
    >
      <FeatureGlow />
      <div className="flex flex-col gap-2">
        <h2 id={titleId} className="text-title font-semibold">
          Talk to us
        </h2>
        <p className="text-ui text-on-feature-muted">
          {home.church || home.loading ? 'Call or write, whichever suits you, or come and see us.' : 'Our phone and email can’t be shown just now. You can still write to us here.'}
        </p>
      </div>

      {home.loading && <RowsLoading />}
      {home.church && (
        <dl className="flex flex-col gap-4">
          {phone && (
            <InfoRow variant="feature" icon={Phone} term="Phone">
              <a href={phone.link} className={LINK}>
                {phone.value}
              </a>
            </InfoRow>
          )}
          {whatsApp && (
            <InfoRow variant="feature" icon={MessageCircle} term="WhatsApp">
              <a href={whatsApp.link} target="_blank" rel="noopener noreferrer" className={LINK}>
                {whatsApp.value} <NewTab />
              </a>
            </InfoRow>
          )}
          {email && (
            <InfoRow variant="feature" icon={Mail} term="Email">
              <a href={email.link} className={LINK}>
                <span className="min-w-0 wrap-anywhere">{email.value}</span>
              </a>
            </InfoRow>
          )}
          <InfoRow variant="feature" icon={MapPin} term="Where we are">
            <a href="#visit" onClick={toSection('visit')} className={LINK}>
              See the map and directions
            </a>
          </InfoRow>
          {times.length > 0 && (
            <InfoRow variant="feature" icon={CalendarDays} term={<span id={timesId}>Service times</span>}>
              <ServiceTimes times={times} labelledBy={timesId} />
            </InfoRow>
          )}
        </dl>
      )}
    </section>
  );
}
