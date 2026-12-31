import { useEffect, useRef, useState } from 'react';
import { loadPreview } from '@/lib/files/squareImage';
import { MAX_PICTURES, chosenPictureProblem } from '../utils/pictures';

/**
 * Pictures chosen for an event before its first save (phase Q item 6): kept
 * on the device in order (the first is the cover), each read to be drawn on
 * the page (never shown from a local `blob:` address, which the live site's
 * image rules don't allow) and let go when it's removed or the page closes.
 * @returns {{
 *   pictures: { id: string, file: File, image: { bitmap: ImageBitmap } }[],
 *   problem: string | null,
 *   add: (file: File) => Promise<void>,
 *   makeCover: (id: string) => void,
 *   remove: (id: string) => void,
 * }} `problem`: why the last picture chosen wasn't kept
 */
export function useChosenPictures() {
  const [pictures, setPictures] = useState([]);
  const [problem, setProblem] = useState(null);
  const count = useRef(0);
  // Kept or still being read: one chosen while another is read counts that one too.
  const held = useRef(0);
  // The pictures as last drawn, for letting every one go when the page closes.
  const latest = useRef(pictures);
  useEffect(() => {
    latest.current = pictures;
  }, [pictures]);
  useEffect(() => () => latest.current.forEach((picture) => picture.image.bitmap.close?.()), []);

  return {
    pictures,
    problem,
    async add(file) {
      const why = chosenPictureProblem(file) ?? (held.current >= MAX_PICTURES ? 'The event takes 6 pictures at most.' : null);
      setProblem(why);
      if (why) return;
      held.current += 1;
      try {
        const bitmap = await loadPreview(file);
        count.current += 1;
        const id = `chosen-${count.current}`;
        setPictures((current) => [...current, { id, file, image: { bitmap } }]);
      } catch {
        held.current -= 1;
        setProblem('This picture can’t be opened. Choose another.');
      }
    },
    makeCover(id) {
      setPictures((current) => [...current.filter((picture) => picture.id === id), ...current.filter((picture) => picture.id !== id)]);
    },
    remove(id) {
      const picture = pictures.find((each) => each.id === id);
      if (!picture) return;
      held.current -= 1;
      picture.image.bitmap.close?.();
      setPictures((current) => current.filter((each) => each.id !== id));
    },
  };
}
