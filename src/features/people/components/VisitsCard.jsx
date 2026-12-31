import { Footprints } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { Panel } from '@/components/ui/Panel/Panel';
import { SegmentBar } from '@/components/ui/SegmentBar/SegmentBar';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatChurchDate } from '@/lib/format/format';
import { useTakeBackVisit } from '../api/usePeople';
import { formVisitOn, MEMBER_AT_VISIT, visitsSoFar } from '../utils/visits';
import { RecordVisitDialog } from './RecordVisitDialog';

const ROW = 'flex items-start justify-between gap-3 border-t border-line pt-2.5 first:border-t-0 first:pt-0';

const COUNT = 'flex flex-col gap-2';
const HINT = 'The fifth visit makes them a member.';

/** One visit: its service, the day, and who recorded it; Take back for someone who may. */
function VisitRow({ name, day, first, note, onTakeBack }) {
  return (
    <li className={ROW}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ui font-medium text-ink wrap-break-word">
          {name}
          {first && (
            <Badge tone="brand" size="xs">
              First visit
            </Badge>
          )}
        </span>
        <span className="text-caption text-ink-muted">{formatChurchDate(day)}</span>
        {note && <span className="text-caption text-ink-muted">{note}</span>}
      </span>
      {onTakeBack && (
        <Button
          size="sm"
          variant="ghost"
          className="shrink-0"
          aria-label={`Take back the visit on ${formatChurchDate(day)}`}
          onClick={onTakeBack}
        >
          Take back
        </Button>
      )}
    </li>
  );
}

/**
 * A first timer's visits (phase O): how many of the five that make a member,
 * over a bar of five (design A), and each visit recorded, newest first, with its service, day and who
 * recorded it. The first-timer form's day of visit is their first when no
 * visit was recorded on it. Whoever follows them up, a Follow-up leader or an
 * admin records a visit, or takes back one recorded by mistake.
 * @param {{ person: object }} props
 */
export function VisitsCard({ person }) {
  const toast = useToast();
  const takeBack = useTakeBackVisit(person.id);
  const [recording, setRecording] = useState(false);
  const [takingBack, setTakingBack] = useState(null);
  const visits = person.visits ?? [];
  const formVisit = formVisitOn(person);
  const count = visitsSoFar(person);

  const confirmTakeBack = () =>
    takeBack.mutateAsync(takingBack.id).then(
      () => toast.success('Visit taken back'),
      (error) => {
        toast.error(errorMessage(error));
        throw error;
      },
    );

  return (
    <Panel
      icon={Footprints}
      title="Visits"
      aside={
        person.can.record_visit && (
          <Button size="sm" variant="secondary" onClick={() => setRecording(true)}>
            Record a visit
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <div className={COUNT}>
          <p className="text-ui text-ink-muted">
            <span className="text-stat font-bold text-ink tabular-nums">{count}</span>
            {` of ${MEMBER_AT_VISIT} visits`}
          </p>
          <SegmentBar total={MEMBER_AT_VISIT} filled={count} tone="success" />
          <p className="text-caption text-ink-muted">{HINT}</p>
        </div>
        {visits.length === 0 && !formVisit ? (
          <p className="text-ui text-ink-muted">No visits recorded yet.</p>
        ) : (
          <ul aria-label="Visits recorded" className="flex flex-col gap-2.5">
            {visits.map((visit) => (
              <VisitRow
                key={visit.id}
                name={visit.service.name}
                day={visit.held_on}
                first={visit.first}
                note={visit.recorded_by ? `Recorded by ${visit.recorded_by.name}` : null}
                onTakeBack={visit.can.delete ? () => setTakingBack(visit) : null}
              />
            ))}
            {formVisit && (
              <VisitRow
                name="Their first visit"
                day={formVisit}
                first
                note={person.source === 'form' ? 'From the first-timer form' : null}
              />
            )}
          </ul>
        )}
      </div>
      {recording && <RecordVisitDialog person={person} onClose={() => setRecording(false)} />}
      <ConfirmDialog
        isOpen={takingBack !== null}
        onOpenChange={(open) => !open && setTakingBack(null)}
        title="Take back this visit?"
        message={
          takingBack &&
          `${takingBack.service.name}, ${formatChurchDate(takingBack.held_on)}. Their visits go down by one, and their status goes back to match.`
        }
        confirmLabel="Take back"
        tone="danger"
        onConfirm={confirmTakeBack}
      />
    </Panel>
  );
}

/** The card while the person loads: its title and button, the count over its bar, and three visits. */
export function VisitsCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Panel icon={Footprints} title="Visits" aside={<Skeleton control="sm" className="w-28" />}>
        <div className="flex flex-col gap-4">
          <div data-skeleton-meter="" className={COUNT}>
            {/* The count's line: as tall as a line of its stat-sized words. */}
            <span className="flex min-h-[1lh] items-center text-stat">
              <Skeleton className="h-6 w-24" />
            </span>
            <Skeleton className="h-1.5 w-full rounded-full" />
            <span className="flex h-4 items-center">
              <Skeleton className="h-3 w-48" />
            </span>
          </div>
          {[0, 1, 2].map((row) => (
            <div key={row} data-skeleton-visit="" className={ROW}>
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 w-36" />
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
