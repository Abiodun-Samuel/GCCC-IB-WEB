import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { isSuperAdmin, useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PersonCell } from '@/components/ui/PersonCell/PersonCell';
import { RoleBadge } from '@/components/ui/RoleBadge/RoleBadge';
import { Skeleton, TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { firstNameOf } from '@/lib/format/format';
import { useChangeRole, useChurchAdmins } from '../api/useAccounts';
import { AccountStatusBadge } from './AccountStatusBadge';
import { AddAdminDialog } from './AddAdminDialog';

const CAPTION = 'Church admins';

/** Who they are, what they may do (and their sign-in, when it isn't active), and Remove for a super admin. */
const columns = ({ me, canChange, onRemove }) =>
  [
    {
      key: 'name',
      header: 'Name',
      primary: true,
      avatar: true,
      wrap: true,
      cell: (account) => (
        <PersonCell
          name={account.name}
          note={account.id === me.account.id ? '(you)' : undefined}
          email={account.email}
          avatarUrl={account.avatar_url}
        />
      ),
    },
    {
      key: 'role',
      header: 'Role',
      cell: (account) => (
        <span className="flex items-center gap-1.5">
          <RoleBadge role={account.role} />
          {account.status !== 'active' && <AccountStatusBadge status={account.status} />}
        </span>
      ),
    },
    canChange && {
      key: 'actions',
      header: 'Actions',
      // A super admin's own role is changed on their account's page, where the last one is kept.
      cell: (account) =>
        account.role === 'admin' && (
          <Button variant="ghost" size="sm" aria-label={`Remove ${account.name} as an admin`} onClick={() => onRemove(account)}>
            Remove
          </Button>
        ),
    },
  ].filter(Boolean);

/**
 * Who runs the church (ADR 0059): its super admins and admins, for both to
 * see. Super admins make a member an admin, or an admin a member again,
 * after a check.
 */
export function ChurchAdmins() {
  const { me } = useSession();
  const toast = useToast();
  const admins = useChurchAdmins();
  const change = useChangeRole();
  const canChange = isSuperAdmin(me);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const tableColumns = columns({ me, canChange, onRemove: setRemoving });

  if (admins.isPending)
    return (
      <div className="flex flex-col gap-4">
        <TableSkeleton columns={tableColumns} rows={2} caption={CAPTION} />
        {canChange && <Skeleton control="md" className="w-36" />}
      </div>
    );
  if (couldNotLoad(admins)) return <ErrorState error={admins.error} onRetry={() => admins.refetch()} />;

  const remove = async () => {
    try {
      await change.mutateAsync({ id: removing.id, role: 'worker' });
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success(`${removing.name} isn’t an admin any more.`);
  };

  return (
    <div className="flex flex-col items-start gap-4">
      <div className="w-full">
        <Table caption={CAPTION} columns={tableColumns} rows={admins.data} rowKey={(account) => account.id} />
      </div>
      {canChange ? (
        <Button onClick={() => setAdding(true)}>
          <UserPlus className="size-4" aria-hidden="true" />
          Add an admin
        </Button>
      ) : (
        <p className="text-caption text-ink-muted">A super admin adds and removes admins.</p>
      )}
      {adding && <AddAdminDialog onClose={() => setAdding(false)} />}
      {removing && (
        <ConfirmDialog
          isOpen
          onOpenChange={(open) => !open && setRemoving(null)}
          title={`Remove ${removing.name} as an admin?`}
          message={`${firstNameOf(removing)} stays a member with their units and the people they follow up, and can’t open the church’s settings any more. They’re signed out now, and can sign in again.`}
          confirmLabel="Remove"
          tone="danger"
          onConfirm={remove}
        />
      )}
    </div>
  );
}
