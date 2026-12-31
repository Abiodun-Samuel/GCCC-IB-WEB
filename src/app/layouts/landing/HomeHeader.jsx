import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { LogIn, Menu, X, Clock } from 'lucide-react';
import { SigningOutOverlay, useSession, useSignOut } from '@/app/session';
import { Link as ButtonLink } from '@/components/ui/Link/Link';
import { AccountMenu } from '../shell/AccountMenu';
import { HeaderControl } from '../shell/HeaderControl';
import { ThemeMenu } from '../shell/ThemeMenu';
import { HomeLogo } from './HomeLogo';
import LiveClock from './LiveClock';
import { useScrollState } from './useScrollState';
import { useSectionLink } from './useSectionLink';
import { pagesToShow } from './websitePages';

/*
 * The old homepage's header (phase H, restored at the owner's word): the
 * church's logo and a live clock, links to the website's pages, and on the right the app's own controls (owner, 2026-12-11:
 * one button family everywhere): the theme menu, and Sign In or the account
 * menu (Dashboard, My profile, Sign out).
 */

/* Closer together until 1280px: all seven, with events and photos to show, only just fit a 1024px page beside the buttons. */
const NAV_LINK_CLS = `
    relative z-10 px-2.5 xl:px-4 py-2.5 font-medium text-sm
    text-gray-600 dark:text-gray-400
    hover:text-[#0998d5] dark:hover:text-[#0998d5]
    transition-colors duration-200
    flex items-center gap-1.5 xl:gap-2.5
`;

const MOBILE_LINK_CLS = `flex items-center gap-3 px-4 py-3 text-sm font-medium
    text-gray-600 dark:text-gray-300
    hover:text-[#0998d5] dark:hover:text-[#0998d5]
    hover:[background:rgba(9,152,213,0.06)]
    transition-all duration-150 rounded-sm`;

/**
 * @param {{ home: ReturnType<typeof import('@/features/homepage').homeChurch>, has?: { events?: boolean, gallery?: boolean } }} props
 *   the church's details; whether there are featured events and gallery photos (Events and Gallery show only then)
 */
const Header = ({ home, has }) => {
    const navItems = pagesToShow(has);
    const { scrolled } = useScrollState();
    const session = useSession();
    const { signingOut, signOut } = useSignOut();
    const isAuthenticated = session.status === 'staff';
    const account = isAuthenticated ? session.me.account : null;

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const menuButtonRef = useRef(null);
    const drawerRef = useRef(null);

    // Escape closes the drawer, handing focus back to its button when it was inside.
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key !== 'Escape') return;
            const wasInside = drawerRef.current?.contains(document.activeElement);
            setMobileMenuOpen(false);
            if (wasInside) menuButtonRef.current?.focus();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    // On phones the drawer closes first (a delay), so the section lands where it will stay.
    const scrollToSection = useSectionLink();

    const toggleMobileMenu = () => setMobileMenuOpen(p => !p);

    const renderDesktopNavItem = (item, i) => {
        const isHash = Boolean(item.section);

        const inner = (
            <>
                <span className="inline-block transition-transform duration-200 group-hover:rotate-[15deg] group-hover:scale-[1.15]">
                    <item.icon strokeWidth={1.6} className="w-4 h-4" aria-hidden="true" />
                </span>
                <span>{item.label}</span>
                <span
                    aria-hidden
                    className="absolute bottom-0 left-3 right-3 h-px bg-[#0998d5] pointer-events-none origin-center scale-x-0 group-hover:scale-x-100 transition-transform duration-200"
                />
                <span
                    aria-hidden
                    className="absolute inset-0 pointer-events-none [background:rgba(9,152,213,0)] group-hover:[background:rgba(9,152,213,0.06)] transition-[background] duration-200"
                />
            </>
        );

        const staggerStyle = { animation: `hdr-fade-down 0.3s ease ${i * 0.05}s both` };

        if (isHash) {
            return (
                <div key={item.label} className="relative group" style={staggerStyle}>
                    <a
                        href={item.href}
                        onClick={(e) => { e.preventDefault(); scrollToSection(item.section); }}
                        className={NAV_LINK_CLS}
                    >
                        {inner}
                    </a>
                </div>
            );
        }

        return (
            <div key={item.label} className="relative group" style={staggerStyle}>
                <Link to={item.href} className={NAV_LINK_CLS}>{inner}</Link>
            </div>
        );
    };

    const renderMobileNavItem = (item) => {
        const isHash = Boolean(item.section);
        const children = (
            <>
                <item.icon strokeWidth={1.6} className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
            </>
        );

        if (isHash) {
            return (
                <a
                    key={item.label}
                    href={item.href}
                    onClick={(e) => {
                        e.preventDefault();
                        setMobileMenuOpen(false);
                        scrollToSection(item.section, 280);
                    }}
                    className={MOBILE_LINK_CLS}
                >
                    {children}
                </a>
            );
        }

        return (
            <Link key={item.label} to={item.href} onClick={() => setMobileMenuOpen(false)} className={MOBILE_LINK_CLS}>
                {children}
            </Link>
        );
    };

    const accountMenu = account && (
        <AccountMenu
            account={{ name: account.name, email: account.email, role: account.role, avatarUrl: account.avatar_url }}
            accountPath="/dashboard/profile"
            dashboardPath="/dashboard"
            onSignOut={() => signOut()}
        />
    );

    const logoAndClock = (logoClass) => (
        <>
            <Link to="/" className="block group w-fit max-w-48">
                <HomeLogo name={home.name} logoUrl={home.logoUrl} loading={home.loading}
                    className={`${logoClass} transition-transform duration-200 group-hover:scale-[1.04]`} />
            </Link>
            <div className="mt-1 flex items-center gap-1.5 cursor-default w-fit">
                <Clock className="w-3 h-3 text-[#0998d5]" style={{ animation: 'hdr-spin 60s linear infinite' }} aria-hidden="true" />
                <LiveClock className="text-xs font-mono font-medium tabular-nums text-[#0998d5]" />
            </div>
        </>
    );

    return (
        <>
            {signingOut && <SigningOutOverlay />}
            {/* Overlay: a click outside closes the drawer; Escape does for the keyboard (above). */}
            <div
                aria-hidden="true"
                className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-200
                    ${mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setMobileMenuOpen(false)}
            />

            <nav
                aria-label="Main"
                className={`fixed top-0 left-0 right-0 z-50
                    bg-white/95 dark:bg-gray-900/95 backdrop-blur-md
                    border-b border-gray-200 dark:border-gray-800
                    transition-shadow duration-300
                    ${scrolled ? 'shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)]' : 'shadow-[0_1px_3px_0_rgba(0,0,0,0.06)]'}`}
            >
                <div className="container mx-auto px-2">

                    {/* ── Desktop ── */}
                    <div className="hidden lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4 xl:gap-8 items-center h-20">
                        <div className="flex flex-col">{logoAndClock('h-14')}</div>

                        <div className="flex items-center justify-center gap-1">
                            {navItems.map((item, i) => renderDesktopNavItem(item, i))}
                        </div>

                        <div className="flex items-center justify-end gap-3">
                            <ThemeMenu />
                            {accountMenu || (
                                <ButtonLink variant="button" to="/sign-in">
                                    <LogIn className="size-4" aria-hidden="true" />
                                    Sign In
                                </ButtonLink>
                            )}
                        </div>
                    </div>

                    {/* ── Mobile ── */}
                    <div className="flex lg:hidden items-center justify-between h-20">
                        {/* The logo gives way on a small phone, never the controls. */}
                        <div className="min-w-0">{logoAndClock('h-12 md:h-14')}</div>

                        <div className="flex shrink-0 items-center gap-2">
                            <ThemeMenu />
                            {accountMenu}
                            <HeaderControl
                                ref={menuButtonRef}
                                label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                                aria-expanded={mobileMenuOpen}
                                onPress={toggleMobileMenu}
                            >
                                {mobileMenuOpen ? <X /> : <Menu />}
                            </HeaderControl>
                        </div>
                    </div>
                </div>

                {/* Mobile drawer */}
                <div
                    ref={drawerRef}
                    className={`lg:hidden border-t border-gray-200 dark:border-gray-800
                        bg-white dark:bg-gray-900 overflow-hidden
                        transition-all duration-[250ms] ease-in-out
                        ${mobileMenuOpen ? 'max-h-[480px] opacity-100' : 'max-h-0 opacity-0'}`}
                    inert={!mobileMenuOpen}
                >
                    <div className="container mx-auto px-4 sm:px-6 py-3 space-y-0.5">
                        {navItems.map((item) => renderMobileNavItem(item))}
                        {!isAuthenticated && (
                            <>
                                <div className="pt-3 pb-1 border-t border-gray-100 dark:border-gray-800" />
                                <ButtonLink variant="button" to="/sign-in" onClick={() => setMobileMenuOpen(false)} className="w-full">
                                    <LogIn className="size-4" aria-hidden="true" />
                                    Sign In
                                </ButtonLink>
                            </>
                        )}
                    </div>
                </div>
            </nav>

            {/* ── Spacer: compensates for fixed nav height ── */}
            <div className="h-20" aria-hidden="true" />
        </>
    );
};

export default Header;
