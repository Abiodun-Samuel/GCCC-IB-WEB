import { useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * Up to two initials: the first letters of the first and last words.
 * @param {string} name
 * @returns {string}
 */
export const initialsOf = (name) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return `${words[0][0]}${last}`.toUpperCase();
};

const SIZES = {
  xs: 'size-7 text-caption',
  sm: 'size-9 text-caption',
  md: 'size-11 text-ui',
  lg: 'size-20 text-section',
  // The person's page (phase R).
  xl: 'size-24 text-section',
};

/**
 * A person's photo, or their initials on our blue (2C item 19). Decoration
 * beside their name, which is always shown: hidden from assistive
 * technology, and initials are drawn with CSS content rather than text, so
 * a control it sits in keeps its own name (WCAG 2.5.3). The gradient starts
 * at primary-700 so white initials pass 4.5:1. A photo that can't load falls
 * back to the initials. In a long list, `loading="lazy"` waits to fetch a
 * photo until it is near the screen.
 * @param {{ name: string, src?: string | null, size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl', loading?: 'eager' | 'lazy', className?: string }} props
 */
export function Avatar({ name, src = null, size = 'sm', loading, className }) {
  const [failed, setFailed] = useState(null);
  const showPhoto = Boolean(src) && failed !== src;

  return (
    <span
      aria-hidden="true"
      data-initials={showPhoto ? undefined : initialsOf(name)}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-primary-700 to-primary-900 font-semibold text-white',
        !showPhoto && 'before:content-[attr(data-initials)]',
        SIZES[size],
        className,
      )}
    >
      {showPhoto && (
        <img
          src={src}
          alt=""
          loading={loading}
          className="size-full object-cover"
          onError={() => setFailed(src)}
        />
      )}
    </span>
  );
}
