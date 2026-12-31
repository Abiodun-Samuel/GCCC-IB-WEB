// The header controls' look, on their own so a page can borrow it without loading react-aria.

/** The square bordered control look of the header (Nurvimo's header controls). */
export const CONTROL_CLASSES =
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-surface/60 text-ink transition-colors hover:bg-surface data-[pressed]:bg-surface outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-focus';

/** For controls that open a menu: drawn as pressed while their menu is open. */
export const CONTROL_OPEN_CLASSES =
  'aria-expanded:border-primary-300 aria-expanded:bg-accent-soft aria-expanded:text-accent';
