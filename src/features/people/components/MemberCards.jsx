import { Clock, KeyRound, Plus, ShieldCheck, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { managesAccount, POSITION_LABELS, ROLE_LABELS, runsChurch, useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { AccountStatusBadge } from '@/features/accounts';
import { AddToUnitDialog } from '@/features/units';
import { formatDateIn } from '@/lib/format/format';
import { MEMBERS_PATH } from '../utils/paths';

const ROW =
  'flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-line pt-2.5 first:border-t-0 first:pt-0';

/**
 * A member's units and their place in each (phase O): Leader, Assistant
 * leader or Member. Admins open a unit from here, and add them to one (ADR 0061).
 * @param {{ person: { id: string, name: string, units: { id: string, name: string, position: string | null }[] } }} props
 */
export function UnitsCard({ person }) {
  const { me } = useSession();
  const isAdmin = runsChurch(me);
  const [joining, setJoining] = useState(false);

  return (
    <Panel
      icon={UsersRound}
      title="Units"
      aside={
        isAdmin && (
          <Button size="xs" variant="ghost" onClick={() => setJoining(true)}>
            <Plus className="size-4" aria-hidden="true" />
            Add to a unit
          </Button>
        )
      }
    >
      {isAdmin && <AddToUnitDialog people={[person]} isOpen={joining} onClose={() => setJoining(false)} />}
      {person.units.length === 0 ? (
        <p className="text-ui text-ink-muted">Not in a unit yet.</p>
      ) : (
        <ul aria-label="Their units" className="flex flex-col gap-2.5">
          {person.units.map((unit) => (
            <li key={unit.id} className={ROW}>
              {isAdmin ? (
                <Link to={`/dashboard/units/${unit.id}`} className="text-ui font-medium wrap-break-word">
                  {unit.name}
                </Link>
              ) : (
                <span className="text-ui font-medium text-ink wrap-break-word">{unit.name}</span>
              )}
              <span className="text-caption text-ink-muted">
                {POSITION_LABELS[unit.position] ?? 'Member'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** The Units card while a member loads: its title (and an admin's button), then two units' names and places. */
export function UnitsCardSkeleton() {
  const { me } = useSession();

  return (
    <div aria-hidden="true">
      <Panel icon={UsersRound} title="Units" aside={runsChurch(me) && <Skeleton control="sm" className="w-28" />}>
        <div className="flex flex-col gap-2.5">
          {['w-32', 'w-24'].map((width) => (
            <div key={width} data-skeleton-row="" className={ROW}>
              <span className="flex h-5 items-center">
                <Skeleton className={`h-3.5 ${width}`} />
              </span>
              <span className="flex h-4 items-center">
                <Skeleton className="h-3 w-16" />
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/**
 * How a member signs in (phase O, was the Glory Team page), for those who see
 * accounts: their role, whether the account is active, invited or
 * deactivated, and when they last signed in; its page manages it.
 * @param {{ person: { id: string, account: { id: string, role: string, status: string, last_sign_in_at: string | null } }, timeZone: string }} props
 */
export function SignInCard({ person, timeZone }) {
  const { me } = useSession();
  const { account } = person;

  return (
    <Panel icon={KeyRound} title="Sign-in">
      <div className="flex flex-col gap-4">
        <dl className="flex flex-col gap-3.5">
          <InfoRow variant="chip" icon={ShieldCheck} term="Role">
            {ROLE_LABELS[account.role] ?? account.role}
          </InfoRow>
          <InfoRow variant="chip" icon={KeyRound} term="Status">
            <AccountStatusBadge status={account.status} />
          </InfoRow>
          <InfoRow variant="chip" icon={Clock} term="Last signed in">
            {account.last_sign_in_at ? formatDateIn(account.last_sign_in_at, timeZone) : 'Never'}
          </InfoRow>
        </dl>
        <Link
          to={`${MEMBERS_PATH}/${person.id}/account`}
          variant="button"
          buttonVariant="secondary"
          className="self-start"
        >
          {managesAccount(me, account) ? 'Manage sign-in' : 'See sign-in details'}
        </Link>
      </div>
    </Panel>
  );
}
