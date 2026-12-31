import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { RoleBadge } from '@/components/ui/RoleBadge/RoleBadge';

/**
 * Who is signed in, at the foot of the sidebar: avatar, name, email and role.
 * Opens the account page.
 * @param {{ account: { name: string, email: string, role: string }, accountPath: string, onNavigate?: () => void }} props
 */
export function UserCard({ account, accountPath, onNavigate }) {
  return (
    <Link
      to={accountPath}
      onClick={onNavigate}
      className="flex flex-col gap-2.5 rounded-control border border-line bg-surface/70 p-2.5 transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus"
    >
      {/* The name reads "My profile: Ada Obi ada@… Coordinator"; the spaces keep the parts apart for screen readers (flex hides them visually). */}
      <span className="sr-only">My profile:</span>{' '}
      <span className="flex items-center gap-3">
        <Avatar name={account.name} src={account.avatarUrl} size="sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-ui font-semibold break-words text-ink">{account.name}</span>{' '}
          <span className="text-caption break-all text-ink-muted">{account.email}</span>
        </span>
      </span>{' '}
      <RoleBadge role={account.role} className="self-start" />
    </Link>
  );
}
