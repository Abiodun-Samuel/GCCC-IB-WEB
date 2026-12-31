import { LockOpen, Lock, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatChurchDate } from '@/lib/format/format';
import { useAttendanceAction } from '../api/useAttendance';
import { AttendanceDialog } from './AttendanceDialog';

/** What each confirmed action asks, says and does; `what` names the attendance ("Sunday service, Sun 6 Dec 2026"). */
const CONFIRMS = {
  finalise: {
    title: (what) => `Finalise the attendance for ${what}?`,
    message: 'No one can change it once it’s final, until a leader of the unit or an admin reopens it.',
    confirmLabel: 'Finalise',
    done: 'Attendance finalised',
  },
  reopen: {
    title: (what) => `Reopen the attendance for ${what}?`,
    message: 'It can be changed again until it’s finalised.',
    confirmLabel: 'Reopen',
    done: 'Attendance reopened',
  },
  delete: {
    title: (what) => `Delete the attendance for ${what}?`,
    message: 'It comes off the list and the statistics. This can’t be undone.',
    confirmLabel: 'Delete attendance',
    tone: 'danger',
    done: 'Attendance deleted',
  },
};

/**
 * Attendance's actions, as the API allows them (`can`): Edit while open;
 * Finalise, Reopen and Delete for the unit's leaders and the admins.
 * @param {{ attendance: { id: string, service: { name: string }, held_on: string, can: { update: boolean, finalise: boolean, reopen: boolean, delete: boolean } } }} props
 */
export function AttendanceRowActions({ attendance }) {
  const toast = useToast();
  const [open, setOpen] = useState(null);
  const finalise = useAttendanceAction('finalise');
  const reopen = useAttendanceAction('reopen');
  const remove = useAttendanceAction('delete');
  const run = { finalise, reopen, delete: remove };
  const what = `${attendance.service.name}, ${formatChurchDate(attendance.held_on)}`;
  const { can } = attendance;
  const items = [
    ...(can.update ? [{ id: 'edit', label: 'Edit', icon: Pencil, onAction: () => setOpen('edit') }] : []),
    ...(can.finalise
      ? [{ id: 'finalise', label: 'Finalise', icon: Lock, onAction: () => setOpen('finalise') }]
      : []),
    ...(can.reopen
      ? [{ id: 'reopen', label: 'Reopen', icon: LockOpen, onAction: () => setOpen('reopen') }]
      : []),
    ...(can.delete
      ? [{ id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setOpen('delete') }]
      : []),
  ];
  const confirmed = (action) =>
    run[action].mutateAsync(attendance.id).then(
      () => toast.success(CONFIRMS[action].done),
      (error) => {
        toast.error(errorMessage(error));
        throw error;
      },
    );

  // The menu goes when nothing's left to do, but an open dialog stays to say why (say, finalised meanwhile).
  return (
    <>
      <RowActions label={`Actions for ${what}`} items={items} />
      {open === 'edit' && <AttendanceDialog attendance={attendance} onClose={() => setOpen(null)} />}
      {Object.entries(CONFIRMS).map(([action, confirm]) => (
        <ConfirmDialog
          key={action}
          isOpen={open === action}
          onOpenChange={(isOpen) => !isOpen && setOpen(null)}
          title={confirm.title(what)}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          tone={confirm.tone}
          onConfirm={() => confirmed(action)}
        />
      ))}
    </>
  );
}
