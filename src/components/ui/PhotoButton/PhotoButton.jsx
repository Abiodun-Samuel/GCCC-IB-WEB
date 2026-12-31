import { cn } from '@/lib/cn';

/**
 * A picture you press (the gallery's tiles, the strips of small photos): the
 * one plain button on the website's pages, since it's a photo, not a button
 * (owner, 2026-12-11: every other button is the app's Button). Named by its
 * photo's words.
 * @param {React.ComponentProps<'button'> & { label: string }} props `label`: the photo's words
 */
export function PhotoButton({ label, className, children, ...props }) {
  return (
    <button type="button" aria-label={label} className={cn('relative cursor-pointer border-0 p-0', className)} {...props}>
      {children}
    </button>
  );
}
