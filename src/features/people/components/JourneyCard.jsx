import { CalendarCheck, Check, Footprints, Route } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Panel } from '@/components/ui/Panel/Panel';
import { SegmentBar } from '@/components/ui/SegmentBar/SegmentBar';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';
import { formatDateIn, formatDay } from '@/lib/format/format';
import { useStatusWords } from '../api/useFollowUpStatuses';
import { visitState } from '../utils/journey';

const STAGE_LOOKS = Object.freeze({
  done: 'text-ink-muted',
  now: 'font-semibold text-ink',
  next: 'text-ink-subtle',
});
const STAGES = 'grid grid-cols-7 gap-1.5';
const FOOTER = 'flex flex-wrap gap-x-8 gap-y-3.5 border-t border-line pt-4';

/** One stage under the bar: ticked when done, a dot when it's where they are (read as the current step). */
function Stage({ label, state, paused }) {
  return (
    <li
      aria-current={state === 'now' ? 'step' : undefined}
      className={cn('flex min-w-0 items-start gap-1.5 text-caption', STAGE_LOOKS[state])}
    >
      {state === 'done' && <Check className="mt-0.5 size-3.5 shrink-0 text-action" aria-hidden="true" />}
      {state === 'now' && (
        <span
          aria-hidden="true"
          className={cn(
            'mt-1 size-2 shrink-0 rounded-full ring-3',
            paused ? 'bg-ink-subtle ring-line' : 'bg-action ring-action/25',
          )}
        />
      )}
      <span className="min-w-0 wrap-break-word">
        {label}
        {state === 'done' && <span className="sr-only">, done</span>}
      </span>
    </li>
  );
}

/** Their two-week visit (phase C): due by its day, overdue (said in words), or done. */
function TwoWeekVisit({ visit, timeZone }) {
  if (visit.state === 'done') return `Done on ${formatDateIn(visit.on, timeZone)}`;
  const dueBy = `Due by ${formatDay(visit.on)}`;
  if (visit.state === 'due') return dueBy;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Badge tone="warning" size="xs">
        Overdue
      </Badge>
      {dueBy}
    </span>
  );
}

/**
 * A first timer's journey (design A, owner 2026-12-22): the church's seven
 * stages (phase C, in its words, phase M) as a bar with each stage named
 * under it, the finished ones ticked and theirs marked; on a phone, where
 * they are and what's next. Then their first visit and their two-week
 * visit. Stopped, the journey is paused: the bar greys and says so. Nothing
 * for a member, or for a stage the church's list doesn't have.
 * @param {{ person: object, timeZone: string }} props
 */
export function JourneyCard({ person, timeZone }) {
  const words = useStatusWords();
  const stages = words.journeyOptions;
  const at = stages.findIndex((stage) => stage.value === person.journey_status);
  if (person.membership !== 'first_timer' || at < 0) return null;

  const paused = Boolean(person.stop_status);
  const next = stages[at + 1];
  const visit = visitState(person, timeZone);
  const stateOf = (index) => (index < at ? 'done' : index === at ? 'now' : 'next');

  return (
    <Panel
      icon={Route}
      title="Journey"
      description={
        paused
          ? 'Paused while their follow-up is stopped.'
          : `Where ${person.first_name} is on the way to becoming a member.`
      }
      aside={<Badge tone="brand">{`Stage ${at + 1} of ${stages.length}`}</Badge>}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2.5">
          <SegmentBar total={stages.length} filled={at + 1} tone={paused ? 'neutral' : 'primary'} />
          {/* On a phone seven names don't fit under the bar: there it says where they are and what's next. */}
          <ol aria-label="Stages" className={cn(STAGES, 'max-md:sr-only')}>
            {stages.map((stage, index) => (
              <Stage key={stage.value} label={stage.label} state={stateOf(index)} paused={paused} />
            ))}
          </ol>
          <p aria-hidden="true" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 md:hidden">
            <Badge tone="brand" size="xs">
              Now
            </Badge>
            <span className="text-ui font-semibold text-ink">{stages[at].label}</span>
            {next && <span className="text-caption text-ink-muted">{`Next: ${next.label}`}</span>}
          </p>
        </div>
        <dl className={FOOTER}>
          <InfoRow variant="chip" icon={Footprints} term="First visit">
            {person.first_visit_on ? (
              formatDay(person.first_visit_on)
            ) : (
              <span className="text-ink-muted">Not yet</span>
            )}
          </InfoRow>
          {visit && (
            <InfoRow variant="chip" icon={CalendarCheck} term="Two-week visit">
              <TwoWeekVisit visit={visit} timeZone={timeZone} />
            </InfoRow>
          )}
        </dl>
      </div>
    </Panel>
  );
}

/** A chip row while it loads: the square, then the term's and the value's lines. */
function ChipRowSkeleton() {
  return (
    <div data-skeleton-row="" className="flex gap-3">
      <Skeleton className="size-8 shrink-0 rounded-inner" />
      <div className="flex flex-col gap-0.5">
        <span className="flex h-4 items-center">
          <Skeleton className="h-3 w-20" />
        </span>
        <span className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-28" />
        </span>
      </div>
    </div>
  );
}

/**
 * The Journey card while a first timer loads: its title and icon, the line
 * under it (their name isn't known yet), the stage badge, the bar, the seven
 * names (on a phone, the Now line) and the two visits.
 */
export function JourneyCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Panel
        icon={Route}
        title="Journey"
        description="Where they are on the way to becoming a member."
        aside={<Skeleton className="h-6 w-24 rounded-full" />}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <Skeleton className="h-1.5 w-full rounded-full" />
            <div className={cn(STAGES, 'max-md:hidden')}>
              {Array.from({ length: 7 }, (_, index) => (
                <span key={index} data-skeleton-stage="" className="flex h-4 items-center">
                  <Skeleton className="h-3 w-4/5" />
                </span>
              ))}
            </div>
            <span className="flex h-5 items-center md:hidden">
              <Skeleton className="h-3.5 w-48" />
            </span>
          </div>
          <div className={FOOTER}>
            <ChipRowSkeleton />
            <ChipRowSkeleton />
          </div>
        </div>
      </Panel>
    </div>
  );
}
