import { Link as RouterLink } from 'react-router';
import { cn } from '@/lib/cn';
import { buttonClasses } from '../Button/Button';

const INLINE = 'font-medium underline underline-offset-4 transition-colors';
const WORDS = {
  inline: `${INLINE} text-accent hover:text-ink`,
  feature: `${INLINE} text-on-feature decoration-on-feature/40 hover:decoration-on-feature`,
};

/**
 * A link inside the app: `inline` in the page's words, `feature` in words on
 * our navy. `variant="button"` looks like a button: primary unless
 * `buttonVariant` says otherwise (any Button variant and size).
 * @param {import('react-router').LinkProps & { variant?: 'inline' | 'feature' | 'button', buttonVariant?: string, buttonSize?: 'lg' | 'md' | 'sm' | 'xs' | 'icon' }} props `buttonSize` `icon` is square: name the link with aria-label.
 */
export function Link({ variant = 'inline', buttonVariant = 'primary', buttonSize = 'md', className, ...props }) {
  return (
    <RouterLink
      className={cn(
        variant === 'button' ? buttonClasses(buttonVariant, buttonSize) : WORDS[variant],
        className,
      )}
      {...props}
    />
  );
}
