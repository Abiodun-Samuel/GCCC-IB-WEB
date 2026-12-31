import { cn } from '@/lib/cn';
import { LogoPicture } from './LogoPicture';

/** The GCCC mark: the fallback wherever no logo has been uploaded (phase A). */
const GCCC_MARK = { png: '/images/logo/gccc.png', webp: '/images/logo/gccc.webp', width: 285, height: 175 };

/** `height` is the image's intrinsic size attribute; the class sets the same height. */
const SIZES = {
  xs: { tile: 'rounded-inner p-0.5', image: 'h-6', height: 24 },
  sm: { tile: 'rounded-control p-1', image: 'h-7', height: 28 },
  md: { tile: 'rounded-control p-2', image: 'h-14', height: 56 },
  // A 56px mark in all, as tall as the homepage header's logo.
  lg: { tile: 'rounded-control p-1', image: 'h-12', height: 48 },
};

/**
 * A logo on a white rounded tile, readable on the navy header and on light
 * pages: the church's own logo, or the GCCC mark when it has none. Until it's
 * known which, or the logo's picture is in, a block holds its place on the
 * same tile (LogoPicture), so the mark never shows first and then changes.
 * @param {{
 *   name: string,
 *   logoUrl?: string | null,
 *   loading?: boolean,
 *   size?: 'xs' | 'sm' | 'md' | 'lg',
 *   className?: string,
 * }} props `name` is the church's name, used in the logo's alt text;
 *   `loading` while the church's details are on their way (its `logoUrl` isn't known yet);
 *   `size` is `xs` in table cells, `sm` for headers, `md` (default) for the public pages and `lg` for the homepage's header.
 */
export function BrandMark({ name, logoUrl, loading = false, size = 'md', className }) {
  const { tile, image, height } = SIZES[size];

  return (
    <span className={cn('inline-flex shrink-0 bg-white', tile, className)}>
      <LogoPicture
        name={name}
        logoUrl={logoUrl}
        loading={loading}
        height={height}
        className={cn(image, 'max-w-48')}
        fallback={
          <picture>
            <source srcSet={GCCC_MARK.webp} type="image/webp" />
            <img
              src={GCCC_MARK.png}
              alt={`${name} logo`}
              width={Math.round((GCCC_MARK.width * height) / GCCC_MARK.height)}
              height={height}
              className={cn(image, 'w-auto')}
            />
          </picture>
        }
      />
    </span>
  );
}
