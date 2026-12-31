import { FileUp, ListChecks, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { seesAllPeople, useSession } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton, TableSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { useUpload } from '../api/useUploads';
import { UploadFileForm } from '../components/UploadFileForm';
import { UploadPreview } from '../components/UploadPreview';
import { FIRST_TIMERS_PATH, MEMBERS_PATH } from '../utils/paths';

const PREVIEW_COLUMNS = ['Row', 'Name', 'Phone', 'Goes to'].map((header) => ({ key: header, header }));

/** A RadioGroup while it loads: its label over a row of option pills. */
function ChoicesSkeleton({ widths }) {
  return (
    <div data-skeleton-choices="" className="flex flex-col gap-1.5">
      <Skeleton className="h-4 w-28" />
      <div className="flex flex-wrap gap-3">
        {widths.map((width, index) => (
          <Skeleton key={`${index}-${width}`} control="md" className={width} />
        ))}
      </div>
    </div>
  );
}

/**
 * The preview's two cards while it loads: the file's groups, then "Add them"
 * with its choices (who they are; for leaders, who gets them) and buttons.
 * @param {{ isLeader: boolean }} props
 */
function PreviewSkeleton({ isLeader }) {
  return (
    <div className="flex flex-col gap-6">
      <div aria-hidden="true">
        <Panel
          icon={ListChecks}
          title={<Skeleton as="span" className="inline-block h-3.5 w-40 align-middle" />}
        >
          <Skeleton control="md" className="mb-4 w-full max-w-md" />
          <TableSkeleton columns={PREVIEW_COLUMNS} rows={3} />
        </Panel>
      </div>
      <div aria-hidden="true">
        <Panel icon={UserPlus} title="Add them">
          <div className="flex flex-col gap-5">
            <ChoicesSkeleton widths={['w-32', 'w-44']} />
            {isLeader ? (
              <div className="flex flex-col gap-4">
                <ChoicesSkeleton widths={['w-16', 'w-28', 'w-48']} />
                <Skeleton className="h-3 w-80 max-w-full" />
              </div>
            ) : (
              <Skeleton className="h-4 w-96 max-w-full" />
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Skeleton control="md" className="w-24" data-skeleton-button="" />
              <Skeleton control="md" className="w-36" data-skeleton-button="" />
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

/** What each kind of upload is called, and the list it belongs to (phase O). */
const UPLOADS = Object.freeze({
  first_timer: {
    title: 'Upload first timers',
    description: 'Add many first timers at once from Excel or CSV.',
    back: { to: FIRST_TIMERS_PATH, label: 'First timers' },
  },
  member: {
    title: 'Upload members',
    description: 'Add many members at once from Excel or CSV, such as the church’s list when you start.',
    back: { to: MEMBERS_PATH, label: 'Members' },
  },
});

/**
 * Uploading people from Excel or CSV (phase 2B design 6): choose the file,
 * then check the preview and add the ready rows. The upload's ID stays in
 * the address (`?upload=`), so a reload keeps the preview. First timers are
 * uploaded from First timers; members from Members, by admins (phase O).
 * @param {{ membership?: 'first_timer' | 'member' }} props
 */
export function UploadPeoplePage({ membership = 'first_timer' }) {
  const kind = UPLOADS[membership];
  const { me } = useSession();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const uploadId = params.get('upload');
  const upload = useUpload(uploadId);
  // Add found it gone (expired, or used in another tab): the same answer as loading it.
  const [gone, setGone] = useState(false);
  const restart = () => {
    setGone(false);
    setParams({}, { replace: true });
  };

  let body;
  if (!uploadId)
    body = (
      <UploadFileForm membership={membership} onUploaded={(preview) => setParams({ upload: preview.id })} />
    );
  else if (gone || (isApiError(upload.error) && upload.error.status === 404))
    body = (
      <Alert
        variant="info"
        action={
          <Button variant="secondary" onClick={restart}>
            Upload a file
          </Button>
        }
      >
        This preview isn’t available any more. Upload the file again.
      </Alert>
    );
  else if (upload.isPending) body = <PreviewSkeleton isLeader={seesAllPeople(me)} />;
  else if (couldNotLoad(upload)) body = <ErrorState error={upload.error} onRetry={() => upload.refetch()} />;
  else
    body = (
      <UploadPreview
        preview={upload.data}
        isLeader={seesAllPeople(me)}
        countryCode={me.church.country_code}
        onAdded={(message, to) => {
          toast.success(message);
          navigate(to);
        }}
        onDiscarded={restart}
        onGone={() => setGone(true)}
      />
    );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={kind.title} icon={FileUp} description={kind.description} back={kind.back} />
      {body}
    </div>
  );
}

/** Uploading members (phase O): admins, from Members. */
export const UploadMembersPage = () => <UploadPeoplePage membership="member" />;
