import { useId } from 'react';
import { NavLink } from 'react-router';
import { navGroups } from '@/app/navigation';
import { cn } from '@/lib/cn';

const ROW = `group flex min-h-10 items-center gap-3 rounded-control px-3 py-2.5 text-ui transition-colors duration-150`;
// Only the current page is heavier (owner, 2026-12-16): with weights of their own, the group names
// and the rows alternated bold and not all the way down. The rows' stronger ink sets them apart
// (ink-subtle for the names would fall short of 4.5:1 on the grey canvas).
const IDLE = 'font-normal text-ink hover:bg-surface/60 hover:text-accent';
const ACTIVE = 'bg-accent-soft font-semibold text-accent';

/** One page in the menu: its icon, its name, and a count when it has one, read out in words. */
function NavRow({ item: { to, label, icon: Icon, end, badge }, onNavigate }) {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        onClick={onNavigate}
        className={({ isActive }) => cn(ROW, isActive ? ACTIVE : IDLE)}
      >
        {({ isActive }) => (
          <>
            <Icon
              className={cn(
                'size-[1.2rem] shrink-0 transition-colors duration-150',
                isActive ? 'text-accent' : 'text-ink-subtle group-hover:text-accent',
              )}
              strokeWidth={isActive ? 2.25 : 2}
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">{label}</span>
            {badge && (
              <>
                <span
                  aria-hidden="true"
                  className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-action px-1.5 text-micro font-semibold text-on-action"
                >
                  {badge.text}
                </span>
                <span className="sr-only">, {badge.label}</span>
              </>
            )}
          </>
        )}
      </NavLink>
    </li>
  );
}

/** A group of pages under its shown name, the list named by it (phase O). */
function NavGroup({ group, onNavigate }) {
  const id = useId();
  const rows = group.items.map((item) => <NavRow key={item.to} item={item} onNavigate={onNavigate} />);
  if (!group.label) {
    return (
      <ul className={cn('flex flex-col gap-1', group.foot && 'mt-2 border-t border-line pt-3')}>{rows}</ul>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <p id={id} className="px-3 pt-3 pb-1 text-caption font-normal text-ink-muted">
        {group.label}
      </p>
      <ul aria-labelledby={id} className="flex flex-col gap-1">
        {rows}
      </ul>
    </div>
  );
}

/**
 * The main nav (Nurvimo's sidebar rows), in its groups (phase O): Home and
 * Inbox, each named group (People, Services, …), then the person's profile
 * and the website at the foot. Rounded rows with an icon, the current page
 * in the accent colour, and a count beside a row that has one (the inbox's
 * unread conversations, phase M), read out in words.
 * @param {{ nav: import('@/app/navigation').NavItem[], onNavigate?: () => void }} props
 */
export function NavRows({ nav, onNavigate }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {navGroups(nav).map((group, index) => (
        <NavGroup key={group.label ?? (group.foot ? 'foot' : index)} group={group} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}
