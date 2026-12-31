import { ChevronDown, CircleUser, LayoutDashboard, LogOut } from 'lucide-react';
import { Button as AriaButton, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { useNavigate } from 'react-router';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { MENU_ITEM_CLASSES, MENU_PANEL_CLASSES } from '@/components/ui/DropdownMenu/DropdownMenu';
import { RoleBadge } from '@/components/ui/RoleBadge/RoleBadge';
import { cn } from '@/lib/cn';
import { CONTROL_CLASSES, CONTROL_OPEN_CLASSES } from './HeaderControl';
import { CONTROL_BLOCK } from '@/components/ui/controlSize';

const ITEM = MENU_ITEM_CLASSES;

/**
 * The avatar control at the right of the header (Nurvimo's account menu): a
 * header with who is signed in, then My profile and Sign out.
 * @param {{ account: { name: string, email: string, role: string }, accountPath: string, dashboardPath?: string, onSignOut: () => void }} props
 *   `dashboardPath`: also offer the way to the app's Home (from the public homepage).
 */
export function AccountMenu({ account, accountPath, dashboardPath, onSignOut }) {
  const navigate = useNavigate();

  return (
    <MenuTrigger>
      <AriaButton
        aria-label={`Account menu: ${account.name}`}
        className={cn(
          CONTROL_CLASSES,
          CONTROL_OPEN_CLASSES,
          `gap-1 p-0.5 pr-1 sm:gap-1.5 sm:pr-1.5 ${CONTROL_BLOCK.md}`,
        )}
      >
        <Avatar name={account.name} src={account.avatarUrl} size="xs" className="size-8 pointer-coarse:size-9" />
        <ChevronDown className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
      </AriaButton>
      <Popover
        data-account-menu
        placement="bottom end"
        offset={10}
        className={cn(MENU_PANEL_CLASSES, 'w-72 overflow-hidden p-0')}
      >
        <div className="flex items-center gap-3 border-b border-line bg-surface-muted px-4 py-4">
          <Avatar name={account.name} src={account.avatarUrl} size="md" />
          <span className="flex min-w-0 flex-col">
            <span className="text-ui font-bold break-words text-ink">{account.name}</span>
            <span className="text-caption break-all text-ink-muted">{account.email}</span>
            <RoleBadge role={account.role} className="mt-1.5" />
          </span>
        </div>
        <Menu className="p-1.5 outline-none">
          {dashboardPath && (
            <MenuItem
              id="dashboard"
              textValue="Dashboard"
              onAction={() => navigate(dashboardPath)}
              className={cn(ITEM, 'text-ink-muted data-[focused]:bg-surface-muted data-[focused]:text-ink')}
            >
              <LayoutDashboard className="size-[1.05rem] shrink-0" aria-hidden="true" />
              Dashboard
            </MenuItem>
          )}
          <MenuItem
            id="account"
            textValue="My profile"
            onAction={() => navigate(accountPath)}
            className={cn(ITEM, 'text-ink-muted data-[focused]:bg-surface-muted data-[focused]:text-ink')}
          >
            <CircleUser className="size-[1.05rem] shrink-0" aria-hidden="true" />
            My profile
          </MenuItem>
          <MenuItem
            id="sign-out"
            textValue="Sign out"
            onAction={onSignOut}
            className={cn(ITEM, 'text-danger-ink data-[focused]:bg-danger-soft')}
          >
            <LogOut className="size-[1.05rem] shrink-0" aria-hidden="true" />
            Sign out
          </MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
