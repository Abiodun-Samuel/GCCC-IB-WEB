import { cn } from '@/lib/cn';

/**
 * The dashboard's one column (owner, 2026-12-03): centred, up to 80rem
 * (max-w-7xl), with the page gutters (16px on phones, 24px from 640px, 32px
 * from 1024px). The signed-in frame puts every page and the footer in it, so
 * their edges line up; a page fills it with its own grid.
 * @param {React.ComponentProps<'div'>} props
 */
export function Container({ className, ...props }) {
  return <div className={cn('mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8', className)} {...props} />;
}
