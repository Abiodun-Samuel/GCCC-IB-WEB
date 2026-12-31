/** The browser chrome colour (`<meta name="theme-color">`) per theme: the canvas. */
const BROWSER_COLOUR = Object.freeze({ light: '#e5e7eb', dark: '#111318' });

/**
 * The theme to show for a choice.
 * @param {import('./preferences').ThemeChoice} choice
 * @param {boolean} prefersDark whether the OS asks for dark
 * @returns {'light' | 'dark'}
 */
export const resolveTheme = (choice, prefersDark) =>
  choice === 'dark' || (choice === 'system' && prefersDark) ? 'dark' : 'light';

/**
 * Shows a theme: the `dark` class and colour scheme on <html>, and the browser
 * colour. public/theme-init.js does the same before the app loads.
 * @param {'light' | 'dark'} resolved
 */
export function applyTheme(resolved) {
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_COLOUR[resolved]);
}
