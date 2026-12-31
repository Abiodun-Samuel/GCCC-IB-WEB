import { MapPin } from 'lucide-react';
import { useId } from 'react';
import { buttonClasses } from '@/components/ui/Button/Button';
import { Link } from '@/components/ui/Link/Link';
import { PageBody } from '@/components/ui/PageHero/PageHero';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { TOUCH_HEIGHT } from '@/components/ui/controlSize';
import { PLAN, toSection } from '@/features/homepage';
// The hook and the words alone, not the feature's index, which also carries its forms' parts.
import { useServiceTimes } from '@/features/services/api/useServiceTimes';
import { weeklyWhen } from '@/features/services/utils/services';
import { cn } from '@/lib/cn';

const LINK = cn('inline-flex items-center', TOUCH_HEIGHT);
const ROW = 'flex flex-col gap-1 border-t border-line-strong py-4';
/** How many services a church usually has in a week. */
const USUAL_TIMES = 3;

/** When it meets each week; nothing for a church with no services saved. */
function WhenWeMeet() {
  const titleId = useId();
  const times = useServiceTimes();
  if (!times.isPending && !times.data?.length) return null;

  return (
    <div>
      <h3 id={titleId} className="text-title font-semibold text-ink">
        When we meet
      </h3>
      {times.isPending ? (
        <div aria-hidden="true" className="mt-4">
          {Array.from({ length: USUAL_TIMES }, (_, index) => (
            <div key={index} data-time-skeleton="" className={ROW}>
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-5 w-56 max-w-full" />
            </div>
          ))}
        </div>
      ) : (
        <ul aria-labelledby={titleId} className="mt-4">
          {times.data.map((service) => (
            <li key={`${service.weekday}-${service.starts_at}-${service.name}`} className={ROW}>
              <span className="text-title font-semibold text-ink">{service.name}</span>
              <span className="text-section text-ink-muted">{weeklyWhen(service)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Where the church is going, when it meets, and what to do next. */
export function JoinUs() {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <PageBody className="grid gap-x-16 gap-y-12 py-14 lg:grid-cols-2 lg:py-20">
        <div className="flex flex-col items-start gap-6">
          <h2 id={titleId} className="text-display font-extrabold tracking-[-0.03em] text-balance text-ink">
            {PLAN}
          </h2>
          <p className="max-w-md text-title font-normal text-ink-muted">Come and be part of it, at any of our services.</p>
          <a href="#visit" onClick={toSection('visit')} className={buttonClasses('primary', 'lg')}>
            <MapPin className="size-5" aria-hidden="true" />
            Find your way here
          </a>
          <p className="flex flex-wrap gap-x-6 gap-y-3 text-section pointer-coarse:gap-y-0">
            <Link to="/sermons" className={LINK}>
              Listen to our sermons
            </Link>
            <Link to="/forms?tab=prayer" className={LINK}>
              Send a prayer request
            </Link>
          </p>
        </div>
        <WhenWeMeet />
      </PageBody>
    </section>
  );
}
