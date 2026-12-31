import { Alert } from '@/components/ui/Alert/Alert';
import { formatCount, plural } from '@/lib/format/format';
import { useSkipReasons } from '../hooks/useSkipReasons';

/** The box the count is in, and its skeleton's. */
export const COUNT_BOX = 'rounded-control border border-line bg-surface-muted px-4 py-3';

const WORDS = Object.freeze({
  group: { everyone: 'That’s everyone in the group.', nobody: 'Nobody in this group can be emailed.' },
  groups: { everyone: 'That’s everyone you chose.', nobody: 'Nobody you chose can get it.' },
  list: { everyone: 'That’s everyone on the list.', nobody: 'Nobody on this list can be emailed.' },
});

const lowerFirst = (words) => words.charAt(0).toLowerCase() + words.slice(1);

/**
 * How many will get an email, and why the others won't, before anything
 * goes: a group's people (phase Q, ADR 0049), several groups' (a newsletter,
 * ADR 0069), or a list's addresses (ADR 0064).
 * @param {{ count: { total: number, will_get: number, left_out: Record<string, number> }, of: 'group' | 'groups' | 'list' }} props
 */
export function WillGetIt({ count, of }) {
  const reasons = useSkipReasons();
  const { total, will_get: willGet, left_out: leftOut } = count;
  if (willGet === 0) return <Alert variant="warning">{WORDS[of].nobody}</Alert>;

  return (
    <div className={COUNT_BOX} role="status">
      <p className="text-ui font-semibold text-ink">{plural(willGet, 'person', 'people')} will get it.</p>
      <p className="mt-0.5 text-caption text-ink-muted">
        {total === willGet
          ? WORDS[of].everyone
          : `${formatCount(total - willGet)} won’t: ${Object.entries(leftOut)
              .map(([reason, people]) => `${lowerFirst(reasons[reason] ?? reason)} (${formatCount(people)})`)
              .join(', ')}.`}
      </p>
    </div>
  );
}
