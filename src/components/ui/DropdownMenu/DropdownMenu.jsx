import { Button as AriaButton, Header, Menu, MenuItem, MenuSection, MenuTrigger, Popover } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_MIN_SQUARE, CONTROL_ROW, POPOVER_SURFACE } from '../controlSize';

/**
 * The menu panel look, shared with other header menus (Nurvimo's control menu).
 * It scrolls: the popover caps its height to the room on screen, and a long
 * menu on a phone would otherwise spill out of it.
 */
export const MENU_PANEL_CLASSES = `min-w-52 overflow-y-auto ${POPOVER_SURFACE} p-1.5 text-ink outline-none data-[entering]:animate-fade-in`;

/** A menu row: compact with a mouse, a control's height on touch, 6px round inside the panel. */
export const MENU_ITEM_CLASSES =
  `flex cursor-pointer items-center gap-3 rounded-inner px-3 text-ui outline-none transition-colors ${CONTROL_ROW}`;
const ITEM = MENU_ITEM_CLASSES;
const ITEM_TONES = {
  default: 'text-ink-muted data-[focused]:bg-surface-muted data-[focused]:text-ink',
  danger: 'text-danger-ink data-[focused]:bg-danger-soft',
};
/** A row that can't be chosen now: its label says why, and the keyboard passes over it. */
const ITEM_DISABLED = 'cursor-default text-ink-subtle';

/** @typedef {{ id: string, label: string, icon?: React.ComponentType<{ className?: string }>, tone?: 'default' | 'danger', disabled?: boolean, onAction: () => void }} MenuAction */

/** @param {{ item: MenuAction }} props */
function Item({ item: { id, label, icon: Icon, tone = 'default', disabled = false, onAction } }) {
  return (
    <MenuItem
      id={id}
      textValue={label}
      onAction={onAction}
      isDisabled={disabled}
      className={cn(ITEM, disabled ? ITEM_DISABLED : ITEM_TONES[tone])}
    >
      {Icon && <Icon className="size-[1.05rem] shrink-0" aria-hidden="true" />}
      {label}
    </MenuItem>
  );
}

/**
 * A button that opens a menu of actions (react-aria): Enter or a click opens
 * it, arrow keys move, Enter picks, Escape closes and focus goes back to the
 * button.
 * @param {{
 *   trigger: React.ReactNode,
 *   triggerLabel?: string,
 *   items?: MenuAction[],
 *   sections?: { id: string, title: string, items: MenuAction[] }[],
 *   triggerClassName?: string,
 * }} props `trigger` is the button's content and names it, unless
 * `triggerLabel` is given (for icon-only content; include any visible text in
 * it). The menu is named after the button (react-aria labels it with the trigger).
 * Give either `items`, or `sections` (titled groups with a rule between them;
 * an empty section is left out). An item's `tone: 'danger'` marks it as
 * destructive, such as Sign out; `disabled: true` shows it greyed and
 * unchosen, with a label that says why ("Reminded today by Bisi Ade").
 */
export function DropdownMenu({ trigger, triggerLabel, items = [], sections, triggerClassName }) {
  return (
    <MenuTrigger>
      <AriaButton aria-label={triggerLabel} className={cn(`flex cursor-pointer items-center justify-center gap-2 rounded-control px-2 ${CONTROL_MIN_SQUARE}`, triggerClassName)}>
        {trigger}
      </AriaButton>
      <Popover placement="bottom end" offset={8} className={MENU_PANEL_CLASSES}>
        <Menu className="outline-none">
          {sections
            ? sections
                .filter((section) => section.items.length > 0)
                .map((section) => (
                  <MenuSection key={section.id} id={section.id} className="border-t border-line pt-1 first:border-t-0 first:pt-0 [&:not(:last-child)]:pb-1">
                    <Header className="px-3 pt-1.5 pb-1 text-micro font-semibold text-ink-subtle">{section.title}</Header>
                    {section.items.map((item) => (
                      <Item key={item.id} item={item} />
                    ))}
                  </MenuSection>
                ))
            : items.map((item) => <Item key={item.id} item={item} />)}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
