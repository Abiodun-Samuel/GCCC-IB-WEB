import { Image } from 'lucide-react';
import { useState } from 'react';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { RelativeTime } from '@/components/ui/RelativeTime/RelativeTime';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { useEmailImages } from '../api/useEmailImages';
import { DeleteImageDialog } from '../components/DeleteImageDialog';
import { describeUse } from '../utils/imageUses';

const BACK = { to: '/dashboard/messages', label: 'Messages' };
/** The grid the pictures and their placeholders share. */
const GRID = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3';
const THUMBNAIL = 'aspect-8/5 w-full rounded-inner object-cover';

/** One picture: what it is, who added it when, where it's used, and Delete for an admin or its uploader. */
function PictureCard({ image, timeZone }) {
  const [deleting, setDeleting] = useState(false);

  return (
    <li>
      <Card className="flex h-full flex-col gap-3 p-3">
        <img src={image.thumbnail_url} alt="" width={320} height={200} loading="lazy" className={`${THUMBNAIL} bg-surface-muted`} />
        <div className="flex flex-col gap-1 px-1">
          <h2 className="text-ui font-semibold break-all text-ink">{image.file_name}</h2>
          <p className="text-caption text-ink-muted">
            {image.uploaded_by?.name ?? 'Someone'}, <RelativeTime iso={image.created_at} timeZone={timeZone} />
          </p>
        </div>
        <div className="flex flex-1 flex-col gap-1 px-1 text-caption">
          {image.used_in.length > 0 ? (
            <>
              <span className="text-ink-muted">Used in</span>
              <ul className="flex flex-col gap-0.5 text-ink">
                {image.used_in.map((use) => (
                  <li key={`${use.type}-${use.id}`} className="wrap-break-word">
                    {describeUse(use)}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <span className="text-ink-muted">Not in any template or email waiting to go.</span>
          )}
        </div>
        {image.can_delete && (
          <div className="px-1">
            <Button variant="secondary" size="sm" aria-label={`Delete ${image.file_name}`} onClick={() => setDeleting(true)}>
              Delete
            </Button>
            <DeleteImageDialog image={image} isOpen={deleting} onOpenChange={setDeleting} />
          </div>
        )}
      </Card>
    </li>
  );
}

/** The grid while it loads: the same cards, thumbnail, name, who and when, uses and button. */
function PicturesSkeleton() {
  return (
    <div className={GRID} data-testid="pictures-skeleton">
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="flex flex-col gap-3 p-3" data-skeleton-card>
          <Skeleton className={THUMBNAIL} data-skeleton-thumbnail />
          <div className="flex flex-col gap-1.5 px-1">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
          <Skeleton className="mx-1 h-3.5 w-3/4" />
          <Skeleton className="mx-1 h-8 w-20" />
        </Card>
      ))}
    </div>
  );
}

/**
 * The pictures for emails (phase B, spec 17.4): every picture uploaded,
 * newest first, where each is used, and Delete. One still in a template or
 * an email waiting to go (scheduled, to an event's registrations, or for a
 * birthday) stays until it's taken out.
 */
export function EmailImagesPage() {
  const { me } = useSession();
  const [page, setPage] = useState(1);
  const images = useEmailImages(page);

  let content;
  if (images.isPending) content = <PicturesSkeleton />;
  else if (couldNotLoad(images)) content = <ErrorState error={images.error} onRetry={() => images.refetch()} />;
  else if (images.data.data.length === 0) {
    content = <EmptyState icon={Image} title="No pictures yet" description="Add one from a message or a template: pick Picture above the text." />;
  } else {
    content = (
      <>
        <ul aria-label="Pictures" className={GRID}>
          {images.data.data.map((image) => (
            <PictureCard key={image.id} image={image} timeZone={me.church.timezone} />
          ))}
        </ul>
        <Pagination meta={images.data.meta} onPageChange={setPage} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Images"
        icon={Image}
        back={BACK}
        description="Pictures for emails. One still in a template or an email waiting to go stays until it’s taken out."
      />
      {content}
    </>
  );
}
