import { ClipboardCheck, Crown, FileSpreadsheet, FileText, Mail, Pencil, Trash2, UserPlus, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { runsChurch, useSession } from '@/app/session';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { useChooseAttendanceUnit } from '@/features/attendance';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteUnit, useDownloadUnitList, useRenameUnit } from '../api/useUnits';
import { AddUnitMemberDialog } from './AddUnitMemberDialog';
import { ChooseLeadersDialog } from './ChooseLeadersDialog';
import { UnitNameDialog } from './UnitNameDialog';

/** What the attendance question says, naming the unit that stops when there is one. */
const attendanceMessage = (name, current) =>
  `Everyone in ${name} will record attendance, and its leaders will finalise it.${current ? ` ${current} will stop.` : ''}`;

/**
 * A unit's actions on the Units page (phase Q item 7), in three groups:
 * - People: View members and Add a member (admins and the unit's leaders),
 *   Choose leaders (admins);
 * - Reach them (admins): Email the unit, Download the list as Excel or PDF;
 * - The unit (admins): Let it record attendance (not the Follow-up unit,
 *   nor the one that already does), Rename, and Delete for any unit but the
 *   Follow-up unit, which the church always keeps (ADR 0022).
 * The API decides each; these only show what it allows.
 * @param {{
 *   unit: { id: string, name: string, kind: string | null, leaders: object[], can: { manage: boolean, appoint: boolean } },
 *   attendanceUnit: string | null,
 * }} props `attendanceUnit`: the name of the unit that records attendance now, if any.
 */
export function UnitRowActions({ unit, attendanceUnit }) {
  const { me } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const rename = useRenameUnit();
  const remove = useDeleteUnit();
  const download = useDownloadUnitList(unit);
  const chooseAttendance = useChooseAttendanceUnit();
  const [open, setOpen] = useState(null);
  const isAdmin = runsChurch(me);

  const downloadAs = (format) => download.mutate(format, { onError: (error) => toast.error(errorMessage(error)) });
  const throwAfterToast = (error) => {
    toast.error(errorMessage(error));
    throw error;
  };

  const sections = [
    {
      id: 'people',
      title: 'People',
      items: [
        { id: 'view', label: 'View members', icon: UsersRound, onAction: () => navigate(`/dashboard/units/${unit.id}`) },
        ...(unit.can.manage ? [{ id: 'add', label: 'Add a member', icon: UserPlus, onAction: () => setOpen('add') }] : []),
        ...(unit.can.appoint ? [{ id: 'leaders', label: 'Choose leaders', icon: Crown, onAction: () => setOpen('leaders') }] : []),
      ],
    },
    {
      id: 'reach',
      title: 'Reach them',
      items: isAdmin
        ? [
            {
              id: 'email',
              label: 'Email the unit',
              icon: Mail,
              onAction: () => navigate(`/dashboard/messages/new?audience=unit&unit=${unit.id}`),
            },
            { id: 'xlsx', label: 'Download the list (Excel)', icon: FileSpreadsheet, onAction: () => downloadAs('xlsx') },
            { id: 'pdf', label: 'Download the list (PDF)', icon: FileText, onAction: () => downloadAs('pdf') },
          ]
        : [],
    },
    {
      id: 'unit',
      title: 'The unit',
      items: isAdmin
        ? [
            ...(unit.kind === null
              ? [{ id: 'attendance', label: 'Let it record attendance', icon: ClipboardCheck, onAction: () => setOpen('attendance') }]
              : []),
            { id: 'rename', label: 'Rename', icon: Pencil, onAction: () => setOpen('rename') },
            ...(unit.kind === 'follow_up'
              ? []
              : [{ id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setOpen('delete') }]),
          ]
        : [],
    },
  ];
  const close = () => setOpen(null);

  return (
    <>
      <RowActions label={`Actions for ${unit.name}`} sections={sections} />
      {open === 'add' && <AddUnitMemberDialog unit={unit} onClose={close} />}
      {open === 'leaders' && <ChooseLeadersDialog unit={unit} onClose={close} />}
      {open === 'rename' && (
        <UnitNameDialog
          title={`Rename ${unit.name}`}
          initial={unit.name}
          saveLabel="Save"
          pending={rename.isPending}
          onSave={(name) => rename.mutateAsync({ id: unit.id, name }).then(() => toast.success('Unit renamed'))}
          onClose={close}
        />
      )}
      <ConfirmDialog
        isOpen={open === 'attendance'}
        onOpenChange={(isOpen) => !isOpen && close()}
        title={`Let ${unit.name} record attendance?`}
        message={attendanceMessage(unit.name, attendanceUnit)}
        confirmLabel="Let it record attendance"
        onConfirm={() =>
          chooseAttendance.mutateAsync(unit.id).then(() => toast.success(`${unit.name} records attendance now.`), throwAfterToast)
        }
      />
      <ConfirmDialog
        isOpen={open === 'delete'}
        onOpenChange={(isOpen) => !isOpen && close()}
        title={`Delete ${unit.name}?`}
        message="Everyone in it leaves it. This can’t be undone."
        confirmLabel="Delete unit"
        tone="danger"
        onConfirm={() => remove.mutateAsync(unit.id).then(() => toast.success('Unit deleted'), throwAfterToast)}
      />
    </>
  );
}
