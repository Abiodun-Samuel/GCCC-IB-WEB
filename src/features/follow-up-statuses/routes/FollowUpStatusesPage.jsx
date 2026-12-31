import { CirclePause, Route, Tags } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { Table } from '@/components/ui/Table/Table';
import { useFollowUpStatuses } from '@/features/people';
import { couldNotLoad } from '@/lib/api/queries';
import { ReasonDialog } from '../components/ReasonDialog';
import { ReasonRowActions } from '../components/ReasonRowActions';
import { StageDialog } from '../components/StageDialog';
import { ruleWords } from '../utils/looks';

/** @param {{ text: string | null }} props */
function Meaning({ text }) {
  return text ? <span className="wrap-break-word">{text}</span> : <span className="text-ink-muted">Not described</span>;
}

const stageColumns = (onEdit) => [
  { key: 'stage', header: 'Stage', primary: true, cell: (stage) => <Badge tone={stage.colour}>{stage.label}</Badge> },
  { key: 'description', header: 'What it means', cell: (stage) => <Meaning text={stage.description} /> },
  {
    key: 'actions',
    header: 'Actions',
    cell: (stage) => (
      <Button variant="secondary" size="sm" aria-label={`Edit ${stage.label}`} onClick={() => onEdit(stage)}>
        Edit
      </Button>
    ),
  },
];

const reasonColumns = (order) => [
  {
    key: 'reason',
    header: 'Reason',
    primary: true,
    cell: (reason) => (
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-semibold wrap-break-word">{reason.label}</span>
        {reason.builtin && <Badge size="xs">Built in</Badge>}
        {!reason.active && <Badge size="xs" tone="warning">Retired</Badge>}
      </span>
    ),
  },
  {
    key: 'description',
    header: 'What it means',
    cell: (reason) => (
      <span className="flex flex-col gap-2">
        <Meaning text={reason.description} />
        <span className="flex flex-wrap gap-1.5">
          {ruleWords(reason.rules).map((rule) => (
            <Badge key={rule} size="xs" tone="brand">
              {rule}
            </Badge>
          ))}
        </span>
      </span>
    ),
  },
  { key: 'actions', header: 'Actions', cell: (reason) => <ReasonRowActions reason={reason} order={order} /> },
];

/**
 * The church's follow-up statuses, for admins and super admins (phase M;
 * owner, 2026-12-11: "Names and stop reasons"). The journey's stages keep
 * the app's order, as first timers move along them on their own; admins
 * rename, describe and recolour them. Stop reasons are added, renamed,
 * described, reordered, retired and restored; the built-in ones keep their
 * rules.
 */
export function FollowUpStatusesPage() {
  const statuses = useFollowUpStatuses();
  const [editingStage, setEditingStage] = useState(null);
  const [adding, setAdding] = useState(false);

  let body;
  if (couldNotLoad(statuses)) body = <ErrorState error={statuses.error} onRetry={() => statuses.refetch()} />;
  else {
    const loading = statuses.isPending;
    const order = loading ? [] : statuses.data.stop_reasons.map((reason) => reason.id);
    body = (
      <div className="flex flex-col gap-10">
        <SettingsSection
          layout="stacked"
          title="Journey stages"
          icon={Route}
          description="First timers move along these on their own as they’re reached and come back, in this order. Rename, describe or recolour any."
        >
          {loading ? (
            <TableSkeleton columns={stageColumns(() => {})} rows={7} />
          ) : (
            <Table caption="Journey stages" columns={stageColumns(setEditingStage)} rows={statuses.data.stages} rowKey={(stage) => stage.key} />
          )}
        </SettingsSection>
        <SettingsSection
          layout="stacked"
          title="Stop reasons"
          icon={CirclePause}
          description="Why someone’s follow-up stopped or paused, offered in this order. Built-in reasons keep their rules; the church’s own tell the Follow-up leaders. A retired reason isn’t offered, but anyone already marked with it keeps it."
        >
          {loading ? (
            <TableSkeleton columns={reasonColumns([])} rows={6} />
          ) : (
            <Table caption="Stop reasons" columns={reasonColumns(order)} rows={statuses.data.stop_reasons} rowKey={(reason) => reason.id} />
          )}
        </SettingsSection>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Follow-up statuses"
        icon={Tags}
        description="The words everyone sees for where first timers are on their journey, and why someone’s follow-up stopped."
        actions={<Button onClick={() => setAdding(true)}>Add a stop reason</Button>}
      />
      {body}
      {editingStage && <StageDialog stage={editingStage} onClose={() => setEditingStage(null)} />}
      {adding && <ReasonDialog onClose={() => setAdding(false)} />}
    </>
  );
}
