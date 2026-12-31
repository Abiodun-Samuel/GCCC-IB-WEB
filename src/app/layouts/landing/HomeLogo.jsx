import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
import { LogoPicture } from '@/components/ui/BrandMark/LogoPicture';
import { cn } from '@/lib/cn';

/**
 * The church's logo from Church details, for the homepage's header (owner,
 * 2026-12-11: every logo from the saved details). On a white tile in dark
 * mode, so a dark logo stays readable; the GCCC mark when it has none, and a
 * block of the logo's size until that's known and its picture is in. A wide
 * wordmark shrinks to the room its link gives it, so nothing scrolls sideways.
 * @param {{ name: string, logoUrl?: string | null, loading?: boolean, className?: string }} props
 *   `loading` while the church's details are on their way; `className` sizes the logo (its height).
 */
export function HomeLogo({ name, logoUrl, loading, className }) {
  return (
    <LogoPicture
      name={name}
      logoUrl={logoUrl}
      loading={loading}
      className={cn('max-w-full dark:rounded dark:bg-white dark:p-1', className)}
      fallback={<BrandMark name={name} size="lg" />}
    />
  );
}
