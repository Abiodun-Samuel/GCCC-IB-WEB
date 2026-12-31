import { Plus } from 'lucide-react';
import { Button as AriaButton, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { useNavigate } from 'react-router';
import { MENU_ITEM_CLASSES, MENU_PANEL_CLASSES } from '@/components/ui/DropdownMenu/DropdownMenu';
import { cn } from '@/lib/cn';
import { CONTROL_CLASSES, CONTROL_OPEN_CLASSES } from './HeaderControl';
import { CONTROL_BLOCK, TOUCH_WIDTH } from '@/components/ui/controlSize';

/**
 * The header's "+ New" menu (spec 7.3): each role's common actions. An item
 * either goes somewhere (`to`) or copies the join link in place. Renders
 * nothing when the role has none (members outside Follow-up).
 * @param {{
 *   items: import('../../navigation').QuickAddItem[],
 *   onCopyJoinLink?: () => void,
 *   onOpen?: () => void,
 *   onChosen?: () => void,
 *   className?: string,
 * }} props `onOpen` runs as the menu opens (to load the join link early);
 *   `onChosen` after any choice (the phone drawer closes itself with it).
 */
export function QuickAddMenu({ items, onCopyJoinLink, onOpen, onChosen, className }) {
  const navigate = useNavigate();
  if (items.length === 0) return null;

  const choose = (id) => {
    const item = items.find((candidate) => candidate.id === id);
    onChosen?.();
    if (item.action === 'copy-join-link') onCopyJoinLink?.();
    else navigate(item.to);
  };

  return (
    <MenuTrigger onOpenChange={(open) => open && onOpen?.()}>
      <AriaButton
        aria-label="New"
        className={cn(
          CONTROL_CLASSES,
          CONTROL_OPEN_CLASSES,
          `gap-1.5 px-2.5 text-control font-medium sm:px-3.5 ${CONTROL_BLOCK.md} ${TOUCH_WIDTH}`,
          className,
        )}
      >
        <Plus className="size-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">New</span>
      </AriaButton>
      <Popover placement="bottom end" offset={8} className={MENU_PANEL_CLASSES}>
        <Menu aria-label="New" onAction={(key) => choose(String(key))} className="outline-none">
          {items.map(({ id, label, icon: Icon }) => (
            <MenuItem
              key={id}
              id={id}
              textValue={label}
              className={cn(
                MENU_ITEM_CLASSES,
                'text-ink-muted data-[focused]:bg-surface-muted data-[focused]:text-ink',
              )}
            >
              <Icon className="size-[1.05rem] shrink-0" aria-hidden="true" />
              {label}
            </MenuItem>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
