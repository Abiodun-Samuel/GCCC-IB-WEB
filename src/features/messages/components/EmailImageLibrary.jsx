import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { PictureChoices, PictureChoicesSkeleton } from '@/components/ui/RichTextEditor/PictureChoices';
import { couldNotLoad } from '@/lib/api/queries';
import { useEmailImages } from '../api/useEmailImages';

/**
 * The pictures already uploaded, to pick one for an email (the editor's
 * "Uploaded" tab), a page at a time.
 * @param {{ selected: { url: string } | null, onSelect: (picture: { url: string, width?: number | null }) => void }} props
 */
export function EmailImageLibrary({ selected, onSelect }) {
  const [page, setPage] = useState(1);
  const images = useEmailImages(page);

  if (images.isPending) return <PictureChoicesSkeleton />;
  if (couldNotLoad(images)) return <ErrorState error={images.error} onRetry={() => images.refetch()} />;
  if (images.data.data.length === 0) {
    return <EmptyState title="No pictures yet" description="Upload one in the Upload tab, and it stays here for every email." />;
  }

  const pictures = images.data.data.map((image) => ({
    id: image.id,
    url: image.url,
    thumbnailUrl: image.thumbnail_url,
    name: image.file_name,
    width: image.width,
  }));

  return (
    <div className="flex flex-col gap-3">
      <PictureChoices label="Uploaded pictures" pictures={pictures} selected={selected} onSelect={onSelect} />
      <Pagination meta={images.data.meta} onPageChange={setPage} />
    </div>
  );
}
