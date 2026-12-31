import { Upload } from 'lucide-react';
import { Button as AriaButton, DropZone, FileTrigger, Text } from 'react-aria-components';
import { buttonClasses } from '@/components/ui/Button/Button';
import { useToast } from '@/components/ui/Toast/Toast';
import { PICTURE_TYPES } from '@/lib/files/pictures';
import { droppedPhotos } from '../../utils/photoUpload';

/**
 * Where photos are dropped, a whole folder of them too, or chosen from the
 * device. It takes files from outside only: a card being moved is a 'move',
 * and this is for copies.
 * @param {{ onFiles: (files: File[]) => void, note?: string }} props `note`: where they'll go, when it isn't plain
 */
export function PhotoDropArea({ onFiles, note }) {
  const toast = useToast();
  const drop = async ({ items }) => {
    let files;
    try {
      files = await droppedPhotos(items);
    } catch {
      // A folder that's gone, or that the browser isn't let into.
      toast.error('That couldn’t be read. Open the folder and choose the photos instead.');
      return;
    }
    if (files.length > 0) onFiles(files);
    else toast.error('There are no photos in what you dropped.');
  };

  return (
    <DropZone
      getDropOperation={(_, allowed) => (allowed.includes('copy') ? 'copy' : 'cancel')}
      onDrop={drop}
      className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-control border border-dashed border-info-line bg-accent-soft px-5 py-4 transition-colors data-[drop-target]:border-solid data-[drop-target]:border-accent data-[drop-target]:ring-2 data-[drop-target]:ring-focus"
    >
      <Upload className="hidden size-6 shrink-0 text-accent sm:block" aria-hidden="true" />
      <div className="flex min-w-0 grow basis-64 flex-col gap-0.5">
        <Text slot="label" className="text-ui font-semibold text-ink">
          Drop photos here, as many as you like
        </Text>
        <p className="text-caption text-ink-muted">JPEG, PNG or WebP. Big ones are made smaller first. A photo’s file name becomes its description.</p>
        {note && <p className="text-caption font-medium text-ink">{note}</p>}
      </div>
      <FileTrigger allowsMultiple acceptedFileTypes={PICTURE_TYPES} onSelect={(files) => files?.length && onFiles([...files])}>
        <AriaButton className={buttonClasses()}>Choose photos</AriaButton>
      </FileTrigger>
    </DropZone>
  );
}
