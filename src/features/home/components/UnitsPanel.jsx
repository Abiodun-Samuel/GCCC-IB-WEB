import { UsersRound } from 'lucide-react';
import { POSITION_LABELS } from '@/app/session';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useUnits } from '@/features/units';
import { couldNotLoad } from '@/lib/api/queries';
import { plural } from '@/lib/format/format';

/**
 * Their units on Home (2E; phase F, spec 12): each unit and their place in
 * it, and for a unit they lead, its members and how many have missed 2 or
 * more services in a row, linking to the unit.
 * @param {{ units: { id: string, name: string, position: string }[] }} props
 */
export function UnitsPanel({ units }) {
  const leads = units.some((unit) => unit.position !== 'member');

  return (
    <Panel icon={UsersRound} title="Your units">
      {units.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {units.map((unit) => (
            <li key={unit.id} className="flex flex-col gap-0.5">
              <span className="text-ui break-words">
                <span className="font-semibold">{unit.name}</span>{' '}
                <span className="text-ink-muted">({POSITION_LABELS[unit.position] ?? unit.position})</span>
              </span>
              {leads && unit.position !== 'member' && <LedUnitCounts unitId={unit.id} />}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ui text-ink-muted">Not in a unit yet. Your unit leaders add you.</p>
      )}
    </Panel>
  );
}

/** "12 members", from the units they lead (one request for all). */
function LedUnitCounts({ unitId }) {
  const units = useUnits();
  // A line where the counts go while they load; a word, not silence, if they can't (final review).
  if (units.isPending) return <Skeleton data-skeleton-unit-counts="" className="h-3.5 w-48" />;
  if (couldNotLoad(units))
    return <span className="text-caption text-ink-muted">Its members couldn’t load.</span>;
  const unit = units.data?.find((candidate) => candidate.id === unitId);
  if (!unit) return null;
  return (
    <Link to={`/dashboard/units/${unit.id}`} className="self-start text-caption">
      {plural(unit.members_count, 'member', 'members')}
    </Link>
  );
}
