import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Outlet } from 'react-router';
import { Container } from '@/components/ui/Container/Container';
import { SkipLink } from '@/components/ui/SkipLink/SkipLink';
import { useSidebarOpen } from '@/hooks/useSidebarOpen';
import { cn } from '@/lib/cn';
import { AccountMenu } from './shell/AccountMenu';
import { HeaderBrand } from './shell/HeaderBrand';
import { HeaderControl } from './shell/HeaderControl';
import { NavRows } from './shell/NavRows';
import { QuickAddMenu } from './shell/QuickAddMenu';
import { SidebarDrawer } from './shell/SidebarDrawer';
import { ThemeMenu } from './shell/ThemeMenu';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { UserCard } from './shell/UserCard';
import { SiteFooter } from './SiteFooter';

function Divider() {
  return <span aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-line-strong sm:block" />;
}

/**
 * The signed-in frame, in Nurvimo's dashboard layout: a sticky header on the
 * grey canvas (brand, menu control, + New, theme, account), a collapsible
 * sidebar from 1024px (a slide-in drawer below), the page in `main#main`, and
 * a footer with the church's logo and copyright (phase O).
 * @param {{
 *   name: string,
 *   shortName?: string,
 *   logoUrl?: string | null,
 *   account: { name: string, email: string, role: 'admin' | 'worker' | 'super_admin', avatarUrl?: string | null },
 *   accountPath: string,
 *   nav: import('@/app/navigation').NavItem[],
 *   quickAdd?: { items: import('@/app/navigation').QuickAddItem[], onCopyJoinLink?: () => void, onOpen?: () => void },
 *   onSignOut: () => void,
 *   headerExtra?: React.ReactNode,
 * }} props `name` is the church's, beside its logo, and `shortName` its short form where there's little room.
 *   `logoUrl` is the church's logo; without it, the GCCC mark is shown. `quickAdd` fills the + New menu (none: no button).
 *   `headerExtra` sits before the theme menu (church staff's notification bell).
 */
export function AppShell({
  name,
  shortName,
  logoUrl,
  account,
  accountPath,
  nav,
  quickAdd = { items: [] },
  onSignOut,
  headerExtra,
}) {
  const desktop = useIsDesktop();
  const [sidebarOpen, toggleSidebar] = useSidebarOpen();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // The drawer is for narrow screens. If the screen widens past 1024px while
  // it's open (a tablet turned sideways), close it: left open, its modal
  // would keep the rest of the page inert behind an overlay CSS has hidden.
  if (desktop && drawerOpen) setDrawerOpen(false);

  const onMenu = () => (desktop ? toggleSidebar() : setDrawerOpen(true));

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <SkipLink />

      <header className="sticky top-0 z-40 bg-canvas pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center gap-2 px-3 sm:h-20 sm:gap-3 sm:pr-6 sm:pl-4">
          <HeaderBrand
            name={name}
            shortName={shortName}
            logoUrl={logoUrl}
            to={nav[0]?.to ?? '/'}
            className="flex-1 lg:w-66 lg:flex-none lg:pl-2"
          />
          <HeaderControl
            label="Menu"
            aria-expanded={desktop ? sidebarOpen : drawerOpen}
            aria-controls={desktop ? 'app-sidebar' : undefined}
            onPress={onMenu}
          >
            <Menu />
          </HeaderControl>
          <Divider />
          <QuickAddMenu
            items={quickAdd.items}
            onCopyJoinLink={quickAdd.onCopyJoinLink}
            onOpen={quickAdd.onOpen}
          />
          <div className="flex shrink-0 items-center gap-1.5 sm:ml-auto sm:gap-2.5">
            <Divider />
            {headerExtra}
            <ThemeMenu className="hidden sm:inline-flex" />
            <AccountMenu account={account} accountPath={accountPath} onSignOut={onSignOut} />
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <div
          id="app-sidebar"
          inert={!sidebarOpen}
          className={cn(
            'sticky top-20 hidden h-[calc(100dvh-5rem)] shrink-0 self-start overflow-hidden transition-[width,visibility] duration-300 ease-in-out motion-reduce:transition-none lg:block',
            // Hidden once collapsed; visibility waits for the width transition to finish.
            sidebarOpen ? 'visible w-66' : 'invisible w-0',
          )}
        >
          <div className="flex h-full w-66 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-4">
              <NavRows nav={nav} />
            </div>
            {/* The line shows the menu goes on under it, where a row is cut by the scroll (phase Q). */}
            <div className="shrink-0 border-t border-line-strong px-3 pt-3 pb-4">
              <UserCard account={account} accountPath={accountPath} />
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
            {/* One centred column beside the sidebar (owner, 2026-12-03); each page fills it with its own grid. */}
            <Container className="py-6">
              <Outlet />
            </Container>
          </main>
          <SiteFooter name={name} logoUrl={logoUrl} />
        </div>
      </div>

      <SidebarDrawer
        isOpen={drawerOpen}
        onOpenChange={setDrawerOpen}
        name={name}
        shortName={shortName}
        logoUrl={logoUrl}
        nav={nav}
        account={account}
        accountPath={accountPath}
        quickAdd={quickAdd}
      />
    </div>
  );
}
