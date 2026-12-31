import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { MENU_ITEM_CLASSES, MENU_PANEL_CLASSES } from '@/components/ui/DropdownMenu/DropdownMenu';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';
import { CONTROL_OPEN_CLASSES, HeaderControl } from './HeaderControl';

const OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

/**
 * The theme control (Nurvimo's theme toggle): a moon in light mode, a sun in
 * dark, opening Light / Dark / System. The choice is remembered on this device.
 * @param {{ className?: string }} props
 */
export function ThemeMenu({ className }) {
  const { choice, resolved, setChoice } = useTheme();

  return (
    <MenuTrigger>
      <HeaderControl label="Theme" className={cn(CONTROL_OPEN_CLASSES, className)}>
        {resolved === 'dark' ? <Sun /> : <Moon />}
      </HeaderControl>
      <Popover placement="bottom end" offset={10} className={cn(MENU_PANEL_CLASSES, 'min-w-44')}>
        <Menu
          aria-label="Theme"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[choice]}
          onSelectionChange={(keys) => setChoice([...keys][0])}
          className="outline-none"
        >
          {OPTIONS.map(({ value, label, icon: Icon }) => (
            <MenuItem
              key={value}
              id={value}
              textValue={label}
              className={cn(
                MENU_ITEM_CLASSES,
                'text-ink-muted data-[focused]:bg-surface-muted data-[focused]:text-ink data-[selected]:bg-accent-soft data-[selected]:font-semibold data-[selected]:text-accent',
              )}
            >
              {({ isSelected }) => (
                <>
                  <Icon className="size-[1.05rem] shrink-0" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {isSelected && <Check className="size-4 shrink-0" aria-hidden="true" />}
                </>
              )}
            </MenuItem>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
