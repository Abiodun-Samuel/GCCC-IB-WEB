import { X } from 'lucide-react';
import { Dialog, Modal as AriaModal, ModalOverlay } from 'react-aria-components';
import { HeaderBrand } from './HeaderBrand';
import { HeaderControl } from './HeaderControl';
import { NavRows } from './NavRows';
import { QuickAddMenu } from './QuickAddMenu';
import { ThemeMenu } from './ThemeMenu';
import { UserCard } from './UserCard';

/**
 * Below 1024px the sidebar slides in from the left as a drawer (Nurvimo's
 * mobile menu): brand and close, + New and theme, the nav, the user card.
 * react-aria traps focus in it, Escape closes it and focus goes back to the
 * menu control.
 * @param {{
 *   isOpen: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   name: string,
 *   shortName?: string,
 *   logoUrl?: string | null,
 *   nav: import('@/app/navigation').NavItem[],
 *   account: { name: string, email: string, role: string },
 *   accountPath: string,
 *   quickAdd: { items: import('@/app/navigation').QuickAddItem[], onCopyJoinLink?: () => void, onOpen?: () => void },
 * }} props
 */
export function SidebarDrawer({
  isOpen,
  onOpenChange,
  name,
  shortName,
  logoUrl,
  nav,
  account,
  accountPath,
  quickAdd,
}) {
  const close = () => onOpenChange(false);

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="fixed inset-0 z-50 bg-overlay backdrop-blur-sm data-[entering]:animate-fade-in lg:hidden"
    >
      <AriaModal className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] animate-drawer-in flex-col bg-canvas shadow-2xl">
        <Dialog
          aria-label="Menu"
          className="flex h-full min-h-0 flex-col pt-[env(safe-area-inset-top)] outline-none"
        >
          <div className="flex h-16 shrink-0 items-center justify-between gap-3 px-4">
            <HeaderBrand
              name={name}
              shortName={shortName}
              logoUrl={logoUrl}
              to={nav[0]?.to ?? '/'}
              onClick={close}
              className="flex-1"
            />
            <HeaderControl label="Close menu" onPress={close}>
              <X />
            </HeaderControl>
          </div>
          <div className="flex shrink-0 items-center gap-2 border-b border-line px-4 pb-4">
            <QuickAddMenu
              items={quickAdd.items}
              onCopyJoinLink={quickAdd.onCopyJoinLink}
              onOpen={quickAdd.onOpen}
              onChosen={close}
              className="flex-1"
            />
            <ThemeMenu className={quickAdd.items.length === 0 ? 'ml-auto' : undefined} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-4">
            <NavRows nav={nav} onNavigate={close} />
          </div>
          <div className="shrink-0 border-t border-line-strong px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <UserCard account={account} accountPath={accountPath} onNavigate={close} />
          </div>
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}
