import { cn } from '@/lib/cn';
import { useLogoPicture } from './useLogoPicture';

/**
 * The logo's room while it isn't there yet: a pulsing block as tall as the
 * logo and as wide as a church's name written out beside its mark. Logos sit
 * on white in both themes, so the block is our navy, faint.
 */
function LogoBlock({ className, ...props }) {
  return (
    <span data-logo-skeleton="" className={cn('block aspect-7/2 w-auto max-w-full', className)} {...props}>
      <span className="block size-full animate-pulse rounded-inner bg-navy/15" />
    </span>
  );
}

/**
 * A church's logo that never changes in front of anyone (owner, 2026-12-30:
 * "prevent this flickering and jumping effect"). Until it's known which logo,
 * and until its picture has downloaded, a block of the same height holds its
 * place; `fallback` shows only once there's no logo to wait for.
 * @param {{
 *   name: string,
 *   logoUrl?: string | null,
 *   loading?: boolean,
 *   className?: string,
 *   fallback: React.ReactNode,
 * } & React.ComponentProps<'img'>} props
 *   `loading`: the church's details are on their way, so whether it has a logo isn't known yet;
 *   `className` sizes the logo and its block alike; `fallback`: what a church with no logo has, or one whose picture can't be fetched
 */
export function LogoPicture({ name, logoUrl, loading = false, className, fallback, ...props }) {
  const { status, onLoad, onError } = useLogoPicture(logoUrl);
  const alt = `${name} logo`;

  if (!logoUrl && loading) return <LogoBlock role="img" aria-label={alt} className={className} />;
  if (!logoUrl || status === 'failed') return fallback;

  const ready = status === 'ready';
  return (
    <>
      {!ready && <LogoBlock aria-hidden="true" className={className} />}
      <img
        src={logoUrl}
        alt={alt}
        onLoad={onLoad}
        onError={onError}
        // Out of the way until it's in: with no size of its own yet, it would collapse its tile, then push it open.
        className={ready ? cn('w-auto object-contain', className) : 'absolute size-px opacity-0'}
        {...props}
      />
    </>
  );
}
