import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Table } from '@/components/ui/Table/Table';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatCount } from '@/lib/format/format';
import { useUpdateSermonGroup } from '../api/useSermons';

/** The playlists' columns; `onToggle` hides or shows one. */
export const playlistColumns = (onToggle = () => {}, pending = null) => [
  { key: 'title', header: 'Playlist', primary: true, cell: (row) => <span className="font-semibold wrap-break-word">{row.title}</span> },
  { key: 'sermons', header: 'Sermons', cell: (row) => <span>{formatCount(row.sermons_count)}</span> },
  { key: 'showing', header: 'Showing', cell: (row) => <span>{formatCount(row.visible_count)}</span> },
  { key: 'status', header: 'Status', cell: (row) => (row.hidden ? <Badge>Hidden</Badge> : <Badge tone="success">Showing</Badge>) },
  {
    key: 'actions',
    header: 'Actions',
    cell: (row) => (
      <Button size="sm" variant="secondary" aria-label={`${row.hidden ? 'Show' : 'Hide'} ${row.title}`} loading={pending === row.id} onClick={() => onToggle(row)}>
        {row.hidden ? 'Show' : 'Hide'}
      </Button>
    ),
  },
];

/**
 * The channel's playlists, for admins (phase K): how many sermons each
 * holds and shows, and hiding one that isn't sermons (its sermons go with
 * it, except those moved elsewhere).
 * @param {{ rows: object[] }} props
 */
export function PlaylistsTable({ rows }) {
  const update = useUpdateSermonGroup();
  const toast = useToast();
  const toggle = (row) =>
    update.mutate(
      { id: row.id, hidden: !row.hidden },
      {
        onSuccess: () => toast.success(row.hidden ? `${row.title} shows again.` : `${row.title} is hidden, with its sermons.`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  return <Table caption="Playlists" columns={playlistColumns(toggle, update.isPending ? update.variables?.id : null)} rows={rows} rowKey={(row) => row.id} />;
}
