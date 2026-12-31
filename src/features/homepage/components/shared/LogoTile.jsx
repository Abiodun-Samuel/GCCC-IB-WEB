import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
import { cn } from '@/lib/cn';

/**
 * Where a photo of the hero's or About's goes while there are none (owner,
 * 2026-12-28: "use a placeholder for hero and about section"): the church's
 * logo on soft blue, filling its place. Decoration: the header names the logo.
 * @param {{ name: string, logoUrl?: string | null, size?: 'sm' | 'md', className?: string }} props
 */
export function LogoTile({ name, logoUrl, size = 'md', className }) {
  return (
    <span aria-hidden="true" className={cn('grid size-full place-items-center overflow-hidden bg-[#e6f3fc] p-3 dark:bg-[#0e2a40]', className)}>
      <BrandMark name={name} logoUrl={logoUrl} size={size} className="max-w-full shrink" />
    </span>
  );
}
