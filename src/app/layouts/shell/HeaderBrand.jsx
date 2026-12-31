import { Link } from 'react-router';
import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
import { cn } from '@/lib/cn';

/**
 * The header's brand: the church's logo on its white tile and its name (the
 * app is the church's, phase N). The logo comes first. What it leaves of the
 * row decides how the name shows: in full, as its short form, or not at all
 * (a wide logo on a phone already says it); it's read out in full whichever,
 * and it's in the tooltip. Give it a width of its own (`flex-1`): a logo wider
 * than that shrinks to fit, so nothing runs under the header's controls.
 * @param {{ name: string, shortName?: string, logoUrl?: string | null, to: string, onClick?: () => void, className?: string }} props
 *   `name` is the church's, `shortName` its short form (the API works it out).
 */
export function HeaderBrand({ name, shortName = name, logoUrl, to, onClick, className }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn(
        'flex min-w-0 items-center rounded-control focus-visible:outline-2 focus-visible:outline-focus',
        className,
      )}
    >
      <BrandMark name={name} logoUrl={logoUrl} size="sm" className="max-w-50 min-w-0 shrink [&_img]:max-w-full" />
      <span className="sr-only">{name}</span>
      <span aria-hidden="true" className="@container min-w-0 flex-1 text-ui font-semibold text-ink sm:text-section">
        <span title={name} className="hidden truncate pl-2.5 @min-[6.5rem]:block">
          {name}
        </span>
        <span title={name} className="hidden truncate pl-2.5 @min-[4.25rem]:block @min-[6.5rem]:hidden">
          {shortName}
        </span>
      </span>
    </Link>
  );
}
