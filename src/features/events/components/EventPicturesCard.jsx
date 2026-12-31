import { Images } from 'lucide-react';
import { EditorCard } from './EditorCard';
import { EventImagesEditor } from './EventImagesEditor';
import { PicturesEditor } from './PicturesEditor';

/**
 * The event's pictures: a saved event's are saved as they change; a new
 * event's are kept on the device and go up once it's saved (phase Q item 6).
 * @param {{ event: object | null, chosen: ReturnType<typeof import('../hooks/useChosenPictures').useChosenPictures> }} props
 */
export function EventPicturesCard({ event, chosen }) {
  return (
    <EditorCard title="Pictures" icon={Images} description="Up to 6. The first is the cover on its card, its page and the homepage.">
      {event ? (
        <EventImagesEditor event={event} />
      ) : (
        <PicturesEditor
          pictures={chosen.pictures}
          onAdd={chosen.add}
          onMakeCover={chosen.makeCover}
          onRemove={chosen.remove}
          addError={chosen.problem ?? undefined}
        />
      )}
    </EditorCard>
  );
}
