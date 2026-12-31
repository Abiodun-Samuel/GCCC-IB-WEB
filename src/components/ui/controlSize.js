// One height per size for buttons and fields, so a field and the button beside
// it line up (UI polish round 2, item 1): 38px with a mouse, 42px on touch
// (WCAG 2.2 AA asks 24), with 14px words (text-control). The owner found 36px
// with 13px words "too high" (2026-12-11) and 34px "too small" (2026-12-12),
// so the words grew with the box this time.
export const CONTROL_HEIGHT = Object.freeze({ lg: 'min-h-11', md: 'min-h-9.5', sm: 'min-h-8.5', xs: 'min-h-7.5' });
export const TOUCH_HEIGHT = 'pointer-coarse:min-h-10.5';

/** Square controls (a header's theme switch, a bell, an icon button): a md button's height, so they line up beside one. */
export const CONTROL_SQUARE = 'size-9.5 pointer-coarse:size-10.5';

/** A large square, the same with a mouse or a finger (a number stepper's − and +, for counting at the door). */
export const CONTROL_SQUARE_LG = 'size-11';

/** A small square inside a field or its toolbar (a date's calendar, the editor's tools); a control's square on touch. */
export const CONTROL_SQUARE_SM = 'size-8.5 pointer-coarse:size-10.5';

/** Rows in a list (menu items, tabs, tick boxes, panel links): 34px with a mouse so lists stay compact, a control's height on touch. */
export const CONTROL_ROW = 'min-h-8.5 pointer-coarse:min-h-10.5';

/** A calendar's day. On touch 40px, or a seventh of a small phone's screen less the calendar's own edges (4.5rem), so a week always fits. */
export const CONTROL_CELL = 'size-8.5 pointer-coarse:size-[min(2.5rem,calc((100vw-4.5rem)/7))]';

/** A control's box at a fixed height (the header's account and New buttons; skeleton stand-ins for buttons and fields). */
export const CONTROL_BLOCK = Object.freeze({ md: 'h-9.5 pointer-coarse:h-10.5', sm: 'h-8.5 pointer-coarse:h-10.5' });

/** At least a control's square, wider for words (a row's … menu). */
export const CONTROL_MIN_SQUARE = 'min-h-9.5 min-w-9.5 pointer-coarse:min-h-10.5 pointer-coarse:min-w-10.5';

/** A button inside a field's edge (show password, clear search): a control's width. */
export const CONTROL_STRIP = 'w-9.5 pointer-coarse:w-10.5';

/** Smaller icon buttons (a toast's close, the footer's social links) grow to a control's square on touch. */
export const TOUCH_SQUARE = 'pointer-coarse:size-10.5';

/** Narrow buttons (a chip's remove, move up/down) grow to a control's width on touch. */
export const TOUCH_WIDTH = 'pointer-coarse:min-w-10.5';

/** Buttons: a 2px ring 1px out from the edge, on the page's colour. */
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-1 focus-visible:ring-offset-canvas';

/** Links, nav rows and header controls: a 2px outline 1px out. */
export const FOCUS_OUTLINE = 'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus';

/** A panel that floats over the page (menus, select lists, the date picker's calendar). */
export const POPOVER_SURFACE =
  'rounded-control border border-line bg-surface-raised shadow-[0_16px_48px_-12px_rgba(15,23,42,0.28)]';

/**
 * The field look (inputs, select triggers, search boxes): Nurvimo's light
 * border, a step darker on hover, and the focus colour when focused (no ring:
 * 1px #0b89c1 is 3.9:1 on white). 16px text on touch screens so iOS doesn't
 * zoom; the placeholder a step smaller there (15px), as the owner asked.
 */
export const FIELD_LOOK =
  'rounded-control border border-line bg-surface text-control text-ink placeholder:text-ink-subtle hover:border-line-strong focus:border-focus focus:outline-none pointer-coarse:text-base pointer-coarse:placeholder:text-section';
