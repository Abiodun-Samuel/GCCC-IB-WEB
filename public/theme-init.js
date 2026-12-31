// Applies the saved theme before the page first paints, so it never flashes
// (dashboard redesign spec 7). A same-origin file because the CSP allows no
// inline scripts. Mirrors src/lib/theme/theme.js and src/lib/theme/preferences.js; keep
// the key, the choices and the colours in step with them.
(() => {
  const CHOICES = ['light', 'dark', 'system'];
  let choice = 'system';
  try {
    const saved = window.localStorage.getItem('gccc_followup.theme');
    if (CHOICES.includes(saved)) choice = saved;
  } catch {
    // Storage blocked: follow the OS.
  }

  const prefersDark =
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = choice === 'dark' || (choice === 'system' && prefersDark);
  const root = document.documentElement;

  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111318' : '#e5e7eb');
})();
