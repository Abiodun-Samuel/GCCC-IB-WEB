import { CalendarDays, Eye, EyeOff, FolderInput, Star, StarOff } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Link } from '@/components/ui/Link/Link';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { SelectionBar, tickedOnPage } from '@/components/ui/SelectionBar/SelectionBar';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatFullDay, plural } from '@/lib/format/format';
import { useUpdateSermon, useUpdateSermons } from '../api/useSermons';
import { dayLabel } from '../utils/sermonDays';
import { formatDuration } from '../utils/sermonTime';
import { ChangeDayDialog } from './ChangeDayDialog';
import { MoveSermonsDialog } from './MoveSermonsDialog';
import { SermonThumbnail } from './SermonThumbnail';

const sermonsCount = (count) => plural(count, 'sermon', 'sermons');

/** Whether visitors see it, in a word: showing, hidden, or hidden with its playlist. */
function Visibility({ sermon }) {
  if (sermon.hidden) return <Badge>Hidden</Badge>;
  if (!sermon.visible) return <Badge tone="warning">Playlist hidden</Badge>;
  return <Badge tone="success">Showing</Badge>;
}

const playlistOf = (sermon) => {
  const name = sermon.group?.title ?? 'No playlist';
  return sermon.group_locked ? `${name} (moved)` : name;
};

/** Its day group (phase S), marked when an admin chose it rather than its date. */
const dayOf = (sermon) => (sermon.day_locked ? `${dayLabel(sermon.day)} (changed)` : dayLabel(sermon.day));

/** The admins' sermon list's columns; `actions` builds each row's menu. */
export const sermonColumns = (actions = () => []) => [
  {
    key: 'sermon',
    header: 'Sermon',
    primary: true,
    cell: (row) => (
      <span className="flex items-start gap-3">
        <span className="w-24 shrink-0 overflow-hidden rounded-inner">
          <SermonThumbnail thumbnail={row.thumbnail} sizes="6rem" className="w-full" />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <Link to={`/sermons/${encodeURIComponent(row.video_id)}`} className="font-semibold wrap-break-word">
            {row.title}
          </Link>
          <span className="text-caption text-ink-muted">
            {[formatFullDay(row.preached_at, row.time_zone), formatDuration(row.duration_seconds)].filter(Boolean).join(', ')}
          </span>
        </span>
      </span>
    ),
  },
  { key: 'playlist', header: 'Playlist', cell: (row) => <span className="wrap-break-word">{playlistOf(row)}</span> },
  { key: 'day', header: 'Day', cell: (row) => <span className="wrap-break-word">{dayOf(row)}</span> },
  {
    key: 'status',
    header: 'Status',
    cell: (row) => (
      <span className="flex flex-wrap gap-1.5">
        <Visibility sermon={row} />
        {row.featured && <Badge tone="brand">On the homepage</Badge>}
      </span>
    ),
  },
  { key: 'actions', header: 'Actions', cell: (row) => <RowActions label={`Actions for ${row.title}`} items={actions(row)} /> },
];

/**
 * Over the table: tick every sermon on the page, and once any are ticked,
 * how many and what to do with them: hide, show, move or change their day.
 */
function SermonsSelection({ rows, selected, onChange, onMove, onChangeDay }) {
  const update = useUpdateSermons();
  const toast = useToast();
  const ids = [...selected];
  const set = (hidden) =>
    update.mutate(
      { ids, changes: { hidden } },
      {
        onSuccess: (updated) => {
          toast.success(`${sermonsCount(updated)} ${hidden ? 'hidden' : 'showing again'}.`);
          onChange(new Set());
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <SelectionBar
      label="Selected sermons"
      onPage={tickedOnPage(rows, (row) => selected.has(row.id))}
      onSelectPage={(on) => onChange(on ? new Set(rows.map((row) => row.id)) : new Set())}
      selected={selected.size > 0 ? sermonsCount(selected.size) : null}
      onClear={() => onChange(new Set())}
    >
      <Button size="sm" variant="secondary" onClick={() => set(true)} loading={update.isPending && update.variables?.changes.hidden === true}>
        <EyeOff className="size-4" aria-hidden="true" />
        Hide
      </Button>
      <Button size="sm" variant="secondary" onClick={() => set(false)} loading={update.isPending && update.variables?.changes.hidden === false}>
        <Eye className="size-4" aria-hidden="true" />
        Show
      </Button>
      <Button size="sm" variant="secondary" onClick={() => onMove(rows.filter((row) => selected.has(row.id)))}>
        <FolderInput className="size-4" aria-hidden="true" />
        Move
      </Button>
      <Button size="sm" variant="secondary" onClick={() => onChangeDay(rows.filter((row) => selected.has(row.id)))}>
        <CalendarDays className="size-4" aria-hidden="true" />
        Change day
      </Button>
    </SelectionBar>
  );
}

/**
 * Every sermon as a table, for admins (phase K): tick boxes for acting on
 * many, and each row's menu (hide or show, put on or take off the homepage,
 * move to a playlist, change its day). Ticks clear whenever the list changes (`key` from the
 * page), so nothing out of sight is acted on.
 * @param {{ rows: object[], groups: { id: string, title: string, hidden?: boolean }[] }} props
 */
export function SermonsTable({ rows, groups }) {
  const update = useUpdateSermon();
  const toast = useToast();
  const [selected, setSelected] = useState(() => new Set());
  const [moving, setMoving] = useState(null);
  const [changingDay, setChangingDay] = useState(null);

  const change = (row, changes, done) =>
    update.mutate({ id: row.id, changes }, { onSuccess: () => toast.success(done), onError: (error) => toast.error(errorMessage(error)) });
  const rowActions = (row) => [
    row.hidden
      ? { id: 'show', label: 'Show', icon: Eye, onAction: () => change(row, { hidden: false }, 'Showing again.') }
      : { id: 'hide', label: 'Hide', icon: EyeOff, onAction: () => change(row, { hidden: true }, 'Hidden from the website.') },
    row.featured
      ? { id: 'unfeature', label: 'Take off the homepage', icon: StarOff, onAction: () => change(row, { featured: false }, 'Taken off the homepage.') }
      : { id: 'feature', label: 'Put on the homepage', icon: Star, onAction: () => change(row, { featured: true }, 'On the homepage.') },
    { id: 'move', label: 'Move to a playlist', icon: FolderInput, onAction: () => setMoving([row]) },
    { id: 'day', label: 'Change day', icon: CalendarDays, onAction: () => setChangingDay([row]) },
  ];

  return (
    <>
      <Table
        toolbar={<SermonsSelection rows={rows} selected={selected} onChange={setSelected} onMove={setMoving} onChangeDay={setChangingDay} />}
        caption="Sermons"
        columns={sermonColumns(rowActions)}
        rows={rows}
        rowKey={(row) => row.id}
        selection={{ selectedKeys: selected, onChange: setSelected, rowLabel: (row) => `Select ${row.title}` }}
      />
      <MoveSermonsDialog
        sermons={moving ?? []}
        groups={groups}
        isOpen={moving !== null}
        onOpenChange={(open) => !open && setMoving(null)}
        onMoved={() => {
          setMoving(null);
          setSelected(new Set());
        }}
      />
      <ChangeDayDialog
        sermons={changingDay ?? []}
        isOpen={changingDay !== null}
        onOpenChange={(open) => !open && setChangingDay(null)}
        onChanged={() => {
          setChangingDay(null);
          setSelected(new Set());
        }}
      />
    </>
  );
}
