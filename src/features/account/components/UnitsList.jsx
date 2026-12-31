import { POSITION_LABELS } from '@/app/session';

/**
 * The units you serve in, with your place in each (2E, ADR 0022), read-only:
 * the admin and each unit's leaders add you.
 * @param {{ units: { id: string, name: string, position: string }[] }} props
 */
export function UnitsList({ units }) {
  if (units.length === 0) return <p className="text-ui text-ink-muted">Not in a unit yet.</p>;

  return (
    <ul className="flex flex-col gap-1.5">
      {units.map((unit) => (
        <li key={unit.id} className="text-ui break-words">
          <span className="font-semibold">{unit.name}</span>{' '}
          <span className="text-ink-muted">({POSITION_LABELS[unit.position] ?? unit.position})</span>
        </li>
      ))}
    </ul>
  );
}
