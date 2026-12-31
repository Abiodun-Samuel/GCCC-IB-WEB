import { ListChecks, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Panel } from '@/components/ui/Panel/Panel';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { FormError } from '@/components/ui/FormError/FormError';
import { Table } from '@/components/ui/Table/Table';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { formatCount, plural } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { useStatusWords } from '../api/useFollowUpStatuses';
import { useConfirmUpload, useDiscardUpload } from '../api/useUploads';
import { CHOSEN_SOURCE_OPTIONS } from '../utils/labels';
import { matchSentence } from '../utils/phoneMatch';
import { UploadAssignment } from './UploadAssignment';
import { FIRST_TIMERS_PATH, MEMBERS_PATH } from '../utils/paths';

const nameOf = (row) => row.name ?? '—';
const muted = (text) => <span className="text-ink-muted">{text}</span>;

const phoneColumn = (countryCode) => ({
  key: 'phone',
  header: 'Phone',
  cell: (row) => (row.phone ? formatPhone(row.phone, countryCode) : muted('Not given')),
});

/**
 * A members file's ready rows (phase B): nobody follows them up unless a row
 * names someone, and a phone may already be someone else's in the church.
 */
const MEMBER_READY_COLUMNS = (countryCode, words) => [
  { key: 'row', header: 'Row', cell: (row) => row.row },
  { key: 'name', header: 'Name', cell: nameOf, primary: true },
  phoneColumn(countryCode),
  { key: 'to', header: 'Goes to', cell: (row) => row.assign_to?.name ?? muted('Nobody') },
  {
    key: 'match',
    header: 'Phone also used by',
    cell: (row) => (row.match ? matchSentence(row.match, words) : muted('Nobody else')),
  },
];

const READY_COLUMNS = (countryCode) => [
  { key: 'row', header: 'Row', cell: (row) => row.row },
  { key: 'name', header: 'Name', cell: nameOf, primary: true },
  phoneColumn(countryCode),
  {
    key: 'to',
    header: 'Goes to',
    cell: (row) => {
      if (row.assign_to) return row.assign_to.name;
      return row.follow_up_unknown
        ? 'Not someone who can sign in here, so they’ll go to your choice'
        : 'Your choice';
    },
  },
];
const PROBLEM_COLUMNS = [
  { key: 'row', header: 'Row', cell: (row) => row.row },
  { key: 'name', header: 'Name', cell: nameOf, primary: true },
  { key: 'reasons', header: 'Why', cell: (row) => row.reasons.join(' ') },
];
const EXISTING_COLUMNS = (words) => [
  { key: 'row', header: 'Row', cell: (row) => row.row },
  { key: 'name', header: 'Name in the file', cell: nameOf, primary: true },
  { key: 'match', header: 'In your church', cell: (row) => matchSentence(row.match, words) },
];

/** A group's table, with "Showing 100 of 1,840" when the API sent only the first rows. */
function Group({ caption, columns, rows, total }) {
  if (total === 0) return <p className="text-ui text-ink-muted">None.</p>;
  return (
    <div className="flex flex-col gap-3">
      {rows.length < total && (
        <p className="text-caption text-ink-muted">{`Showing ${formatCount(rows.length)} of ${formatCount(total)}`}</p>
      )}
      <Table caption={caption} columns={columns} rows={rows} rowKey={(row) => String(row.row)} />
    </div>
  );
}

/** What the API's confirm answer means, as one sentence. */
const addedMessage = ({ added, skipped }) =>
  [
    `${plural(added, 'person', 'people')} added.`,
    skipped > 0 && `${plural(skipped, 'was', 'were')} added by someone else in the meantime.`,
  ]
    .filter(Boolean)
    .join(' ');

/**
 * Step two of an upload: the three groups, who the rows go to, and Add or
 * Discard (phase 2B design 6.3). A members file (phase B) asks nothing: no
 * way in, and nobody follows them up unless a row names someone.
 * @param {{ preview: object, isLeader: boolean, countryCode: string, onAdded: (message: string, to: string) => void, onDiscarded: () => void, onGone: () => void }} props
 *   `onAdded`'s `to` is the list of who was added: First timers by how they came, or Members newest first.
 *   `onGone`: the upload no longer exists (it expired, or was used in another tab).
 */
export function UploadPreview({ preview, isLeader, countryCode, onAdded, onDiscarded, onGone }) {
  const toast = useToast();
  const words = useStatusWords();
  const confirm = useConfirmUpload(preview.id);
  const discard = useDiscardUpload(preview.id);
  const members = preview.membership === 'member';
  // How everyone in the file came in (phase A): chosen once per file, never guessed.
  const [source, setSource] = useState(null);
  const [choice, setChoice] = useState({ assign: 'me' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const { counts } = preview;

  const add = () => {
    setFormError(null);
    if (!members && !source) {
      setErrors({ source: 'Choose how these people came in.' });
      return;
    }
    setErrors({});
    confirm.mutate(members ? {} : { source, ...choice }, {
      onSuccess: (result) =>
        onAdded(
          addedMessage(result),
          members ? `${MEMBERS_PATH}?sort=-created_at` : `${FIRST_TIMERS_PATH}?source=${source}`,
        ),
      onError: (error) => {
        if (isApiError(error) && error.status === 404) {
          onGone();
          return;
        }
        const fields = isApiError(error) ? error.fieldErrors : {};
        if (fields.source || fields.assign || fields.user_id) {
          setErrors({ source: fields.source?.[0], assign: fields.assign?.[0], user_id: fields.user_id?.[0] });
        } else setFormError(error);
      },
    });
  };

  // An upload that's already gone needs no discarding.
  const discardIt = () =>
    discard.mutate(undefined, {
      onSuccess: onDiscarded,
      onError: (error) =>
        isApiError(error) && error.status === 404 ? onDiscarded() : toast.error(errorMessage(error)),
    });

  return (
    <div className="flex flex-col gap-6">
      <Panel icon={ListChecks} title={preview.file_name}>
        <Tabs
          label="Rows in the file"
          items={[
            {
              id: 'ready',
              label: `Ready (${formatCount(counts.ready)})`,
              content: (
                <Group
                  caption="Ready to add"
                  columns={(members ? MEMBER_READY_COLUMNS : READY_COLUMNS)(countryCode, words)}
                  rows={preview.ready}
                  total={counts.ready}
                />
              ),
            },
            {
              id: 'problems',
              label: `Problems (${formatCount(counts.problems)})`,
              content: (
                <Group
                  caption="Rows with problems"
                  columns={PROBLEM_COLUMNS}
                  rows={preview.problems}
                  total={counts.problems}
                />
              ),
            },
            {
              id: 'existing',
              label: `Already in your church (${formatCount(counts.existing)})`,
              content: (
                <Group
                  caption="Already in your church"
                  columns={EXISTING_COLUMNS(words)}
                  rows={preview.existing}
                  total={counts.existing}
                />
              ),
            },
          ]}
        />
      </Panel>
      <Panel icon={UserPlus} title="Add them">
        <div className="flex flex-col gap-5">
          <FormError error={formError} />
          {members ? (
            <p className="text-ui text-ink-muted">
              They’re added as members. Nobody follows them up unless their row names someone.
            </p>
          ) : (
            <>
              <RadioGroup
                label="How did they come in?"
                options={CHOSEN_SOURCE_OPTIONS}
                value={source}
                onChange={(value) => {
                  setSource(value);
                  setErrors((current) => ({ ...current, source: undefined }));
                }}
                error={errors.source}
              />
              <UploadAssignment isLeader={isLeader} choice={choice} onChange={setChoice} errors={errors} />
            </>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={discardIt}
              loading={discard.isPending}
              disabled={confirm.isPending}
            >
              Discard
            </Button>
            <Button
              onClick={add}
              loading={confirm.isPending}
              disabled={counts.ready === 0 || discard.isPending}
            >
              {`Add ${plural(counts.ready, 'person', 'people')}`}
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
