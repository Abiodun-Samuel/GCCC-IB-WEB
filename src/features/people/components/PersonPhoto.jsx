import { Camera } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { ChoosePhotoButton } from './ChoosePhotoButton';
import { FramePhotoDialog } from './FramePhotoDialog';
import { PhotoViewer } from './PhotoViewer';

/**
 * The face in a person's banner (phase R, ADR 0054; design A): the church's
 * photo of them, which opens large, else their own account photo, else
 * their initials. Those who may change it get a round camera button on the
 * face, named Add photo or Change photo.
 * @param {{ person: object, timeZone: string }} props
 */
export function PersonPhoto({ person, timeZone }) {
  const [bitmap, setBitmap] = useState(null);
  const [viewing, setViewing] = useState(false);
  const { photo } = person;
  // A faint ring sets the face off from the dark banner.
  const face = (
    <Avatar
      name={person.name}
      src={photo?.face_url ?? person.avatar_url}
      size="xl"
      className="ring-4 ring-on-feature/10"
    />
  );

  const chosen = (next) => {
    setViewing(false);
    setBitmap(next);
  };
  const closeFraming = () => {
    bitmap?.close?.();
    setBitmap(null);
  };

  return (
    <div className="relative shrink-0">
      {photo ? (
        <button
          type="button"
          onClick={() => setViewing(true)}
          aria-label={`View ${person.name}’s photo`}
          className="block cursor-zoom-in rounded-full transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {face}
        </button>
      ) : (
        face
      )}
      {person.can?.photo && (
        <div className="absolute -right-1.5 -bottom-1.5">
          <ChoosePhotoButton label={photo ? 'Change photo' : 'Add photo'} icon={Camera} onChosen={chosen} />
        </div>
      )}
      {bitmap && <FramePhotoDialog person={person} bitmap={bitmap} onClose={closeFraming} />}
      {photo && (
        <PhotoViewer
          person={person}
          timeZone={timeZone}
          isOpen={viewing}
          onOpenChange={setViewing}
          onChosen={chosen}
        />
      )}
    </div>
  );
}
