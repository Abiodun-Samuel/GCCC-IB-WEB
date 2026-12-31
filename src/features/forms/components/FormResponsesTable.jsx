import { CircleCheck, Eye, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Link } from '@/components/ui/Link/Link';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { SelectionBar, tickedOnPage } from '@/components/ui/SelectionBar/SelectionBar';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatDateTime } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { useSetFormStatus } from '../api/useFormResponses';
import { formsCount, kindLabel } from '../utils/labels';
import { DeleteFormsDialog } from './DeleteFormsDialog';
import { FormStatusBadges } from './FormStatusBadges';

/** The list's columns; `actions` builds each row's menu. */
export const formColumns = (timeZone, countryCode, actions = () => []) => [
  {
    key: 'from',
    header: 'From',
    primary: true,
    cell: (row) => (
      <span className="flex flex-col gap-0.5">
        <Link to={`/dashboard/form-responses/${row.id}`} className="font-semibold wrap-break-word">
          {row.name}
        </Link>
        {/* A contact message is answered by email (ADR 0066), the others by phone. */}
        <span className="text-caption text-ink-muted wrap-anywhere">{row.email ?? formatPhone(row.phone, countryCode)}</span>
      </span>
    ),
  },
  { key: 'kind', header: 'Form', cell: (row) => <Badge>{kindLabel(row.kind)}</Badge> },
  {
    key: 'message',
    header: 'Message',
    cell: (row) => (
      <span className="flex max-w-md flex-col gap-0.5">
        {row.subject && <span className="line-clamp-1 font-medium text-ink wrap-anywhere">{row.subject}</span>}
        <span className="line-clamp-2 text-ink-muted wrap-break-word">{row.excerpt}</span>
      </span>
    ),
  },
  { key: 'sent', header: 'Sent', cell: (row) => formatDateTime(row.created_at, timeZone) },
  { key: 'status', header: 'Status', cell: (row) => <FormStatusBadges status={row.status} wantsToShare={row.wants_to_share} /> },
  { key: 'actions', header: 'Actions', cell: (row) => <RowActions label={`Actions for ${row.name}’s ${kindLabel(row.kind).toLowerCase()}`} items={actions(row)} /> },
];

/**
 * Over the table: tick every form on the page, and once any are ticked, how
 * many and what to do with them: mark them done, open again, or, for
 * admins, delete.
 */
function FormsSelection({ rows, selected, onChange, canDelete, onDelete }) {
  const status = useSetFormStatus();
  const toast = useToast();
  const ids = [...selected];

  const selectPage = (on) => onChange(on ? new Set(rows.map((row) => row.id)) : new Set());
  const mark = (to) =>
    status.mutate(
      { ids, status: to },
      {
        onSuccess: ({ updated }) => {
          toast.success(to === 'done' ? `${formsCount(updated)} marked done.` : `${formsCount(updated)} open again.`);
          onChange(new Set());
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <SelectionBar
      label="Selected forms"
      onPage={tickedOnPage(rows, (row) => selected.has(row.id))}
      onSelectPage={selectPage}
      selected={selected.size > 0 ? formsCount(selected.size) : null}
      onClear={() => onChange(new Set())}
    >
      <Button size="sm" onClick={() => mark('done')} loading={status.isPending && status.variables?.status === 'done'}>
        <CircleCheck className="size-4" aria-hidden="true" />
        Mark as done
      </Button>
      <Button size="sm" variant="secondary" onClick={() => mark('open')} loading={status.isPending && status.variables?.status === 'open'}>
        <RotateCcw className="size-4" aria-hidden="true" />
        Reopen
      </Button>
      {canDelete && (
        <Button size="sm" variant="secondary" onClick={() => onDelete(ids)}>
          <Trash2 className="size-4" aria-hidden="true" />
          Delete
        </Button>
      )}
    </SelectionBar>
  );
}

/**
 * The website's forms as a table (phase I): tick boxes for acting on many,
 * and each row's own menu (open it, mark it done or open again, and
 * `canDelete` adds deleting: admins only, phase Q). Ticks clear whenever the list
 * changes (`key` from the page), so nothing hidden is ever acted on.
 * @param {{ rows: object[], timeZone: string, countryCode: string, canDelete: boolean }} props
 */
export function FormResponsesTable({ rows, timeZone, countryCode, canDelete }) {
  const navigate = useNavigate();
  const status = useSetFormStatus();
  const toast = useToast();
  const [selected, setSelected] = useState(() => new Set());
  const [deleting, setDeleting] = useState(null);

  const rowActions = (row) => [
    { id: 'open', label: 'Open', icon: Eye, onAction: () => navigate(`/dashboard/form-responses/${row.id}`) },
    row.status === 'open'
      ? {
          id: 'done',
          label: 'Mark as done',
          icon: CircleCheck,
          onAction: () => status.mutate(
              { ids: [row.id], status: 'done' },
              { onSuccess: () => toast.success('Marked done.'), onError: (error) => toast.error(errorMessage(error)) },
            ),
        }
      : {
          id: 'reopen',
          label: 'Reopen',
          icon: RotateCcw,
          onAction: () => status.mutate(
              { ids: [row.id], status: 'open' },
              { onSuccess: () => toast.success('Open again.'), onError: (error) => toast.error(errorMessage(error)) },
            ),
        },
    ...(canDelete ? [{ id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setDeleting([row.id]) }] : []),
  ];

  return (
    <>
      <Table
        toolbar={<FormsSelection rows={rows} selected={selected} onChange={setSelected} canDelete={canDelete} onDelete={setDeleting} />}
        caption="Form responses"
        columns={formColumns(timeZone, countryCode, rowActions)}
        rows={rows}
        rowKey={(row) => row.id}
        selection={{
          selectedKeys: selected,
          onChange: setSelected,
          rowLabel: (row) => `Select ${row.name}’s ${kindLabel(row.kind).toLowerCase()}`,
        }}
      />
      <DeleteFormsDialog
        ids={deleting ?? []}
        isOpen={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        onDeleted={() => {
          setDeleting(null);
          setSelected(new Set());
        }}
      />
    </>
  );
}
