import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge reads any unknown `text-*` as a colour, so without this it
// would drop `text-ui` when a `text-ink` follows. The values mirror theme.css.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['title', 'section', 'control', 'ui', 'caption', 'micro', 'stat', 'headline', 'display'],
      radius: ['control', 'inner'],
    },
  },
});

/**
 * Joins class names, dropping falsy ones; a later Tailwind class wins over an
 * earlier one for the same property.
 * @param {...import('clsx').ClassValue} inputs
 * @returns {string}
 */
export const cn = (...inputs) => twMerge(clsx(inputs));
