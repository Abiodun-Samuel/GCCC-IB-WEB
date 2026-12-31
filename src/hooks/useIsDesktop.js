import { useMediaQuery } from './useMediaQuery';

/**
 * Whether the screen is 1024px or wider (the shell's sidebar), rather than a
 * phone or tablet (the menu drawer).
 */
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');
