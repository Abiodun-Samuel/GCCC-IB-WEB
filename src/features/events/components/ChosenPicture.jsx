import { useEffect, useRef } from 'react';
import { coverCrop } from '@/lib/files/squareImage';
import { cn } from '@/lib/cn';

/**
 * A picture chosen on the device, before it goes up (ADR 0041): drawn to
 * fill its box from the middle, at the screen's sharpness, and drawn again
 * when the box changes size. A canvas, not an image from a local (`blob:`)
 * address, which the live site's image rules don't allow. Decoration, like
 * a saved picture. The box's shape comes from `className`.
 * @param {{ bitmap: ImageBitmap, className?: string }} props `bitmap`: from loadPreview
 */
export function ChosenPicture({ bitmap, className }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const draw = () => {
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const scale = window.devicePixelRatio || 1;
      element.width = Math.round(box.width * scale);
      element.height = Math.round(box.height * scale);
      const part = coverCrop(bitmap.width, bitmap.height, element.width, element.height);
      element
        .getContext('2d')
        ?.drawImage(bitmap, part.x, part.y, part.width, part.height, 0, 0, element.width, element.height);
    };
    const watcher = new ResizeObserver(draw);
    watcher.observe(element);
    return () => watcher.disconnect();
  }, [bitmap]);

  return <canvas ref={canvas} aria-hidden="true" className={cn('bg-surface-muted', className)} />;
}
