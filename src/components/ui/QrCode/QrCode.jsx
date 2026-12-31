import { cn } from '@/lib/cn';
import { qrPath, QR_QUIET_ZONE } from '@/lib/files/qrFiles';

/**
 * A QR code drawn from its grid (one string of 0s and 1s per row), black on
 * white in both themes so phones can scan it from the screen. Scales to its
 * container; give it a width with `className`.
 * @param {{ rows: string[], title: string, className?: string }} props `title`
 *   names the image for screen readers.
 */
export function QrCode({ rows, title, className }) {
  const side = rows.length + 2 * QR_QUIET_ZONE;

  return (
    <svg
      role="img"
      aria-label={title}
      viewBox={`0 0 ${side} ${side}`}
      shapeRendering="crispEdges"
      className={cn('block h-auto w-full', className)}
    >
      <rect width={side} height={side} className="fill-qr-paper" />
      <path d={qrPath(rows)} className="fill-qr-ink" />
    </svg>
  );
}
