import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { ProgressBar } from '@/components/ui/ProgressBar/ProgressBar';
import { plural } from '@/lib/format/format';

const wereNotAdded = (count) => `${plural(count, 'photo wasn’t', 'photos weren’t')} added`;

/**
 * How an upload is going: how far along while it runs, and once it's over the
 * photos that weren't added, each with why, and another try for those it could help.
 * @param {{ uploads: ReturnType<typeof import('../../hooks/usePhotoUploads').usePhotoUploads> }} props
 */
export function UploadStatus({ uploads: { uploading, total, done, failed, retry, dismiss } }) {
  if (uploading) {
    return (
      <div className="flex flex-col gap-1.5 rounded-control border border-line bg-surface px-4 py-3">
        <ProgressBar label={`Uploading ${Math.min(done + 1, total)} of ${total}`} value={done} max={total} />
        {failed.length > 0 && <p className="text-caption text-ink-muted">{`${wereNotAdded(failed.length)}. You’ll see why when the rest are up.`}</p>}
      </div>
    );
  }
  if (failed.length === 0) return null;

  return (
    <Alert
      variant="error"
      title={wereNotAdded(failed.length)}
      action={
        <div className="flex flex-wrap justify-end gap-2">
          {failed.some((job) => job.canRetry) && (
            <Button size="sm" variant="secondary" onClick={retry}>
              Try again
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={dismiss}>
            Dismiss
          </Button>
        </div>
      }
    >
      <ul className="flex max-h-40 flex-col gap-0.5 overflow-y-auto">
        {failed.map(({ file, reason }, index) => (
          <li key={`${index}-${file.name}`} className="wrap-break-word">
            <span className="font-medium">{file.name}</span>: {reason}
          </li>
        ))}
      </ul>
    </Alert>
  );
}
