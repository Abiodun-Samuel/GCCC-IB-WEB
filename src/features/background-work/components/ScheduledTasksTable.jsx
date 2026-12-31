import { Pause } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { formatDateTime, formatShortDateTime } from '@/lib/format/format';
import { LastRun } from './LastRun';
import { TaskActions } from './TaskActions';

const CAPTION = 'Scheduled tasks';

/** When a task runs, and its next run; a paused task says who paused it instead. */
function Runs({ task, timeZone }) {
  return (
    <span className="flex flex-col items-start gap-1">
      <span>{task.runs}</span>
      {task.paused ? (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption font-normal text-ink-muted">
          <Badge tone="warning" icon={Pause} size="xs">
            Paused
          </Badge>
          <span>
            {task.paused_by ? `by ${task.paused_by}, ` : 'since '}
            {formatDateTime(task.paused_at, timeZone)}
          </span>
        </span>
      ) : (
        <span className="text-caption font-normal text-ink-muted">Next: {formatShortDateTime(task.next_run_at, timeZone)}</span>
      )}
    </span>
  );
}

const columns = (timeZone) => [
  {
    key: 'task',
    header: 'Task',
    primary: true,
    wrap: true,
    cell: (task) => (
      <span className="flex flex-col gap-0.5">
        <span>{task.name}</span>
        <span className="text-caption font-normal text-ink-muted">{task.about}</span>
      </span>
    ),
  },
  { key: 'runs', header: 'Runs', cell: (task) => <Runs task={task} timeZone={timeZone} /> },
  { key: 'last', header: 'Last run', wrap: true, cell: (task) => <LastRun last={task.last} timeZone={timeZone} /> },
  { key: 'actions', header: 'Actions', cell: (task) => <TaskActions task={task} /> },
];

/**
 * Every scheduled task (ADR 0057), in the schedule's order: what it does,
 * when it runs in the church's time, how its last run went, and its actions.
 * @param {{ tasks: object[], timeZone: string }} props the API's ScheduledTask list
 */
export function ScheduledTasksTable({ tasks, timeZone }) {
  return <Table caption={CAPTION} columns={columns(timeZone)} rows={tasks} rowKey={(task) => task.key} />;
}

/** The same table while the page loads: one row a task. */
export function ScheduledTasksTableSkeleton({ timeZone }) {
  return <TableSkeleton columns={columns(timeZone)} rows={7} caption={`Loading the ${CAPTION.toLowerCase()}`} />;
}
