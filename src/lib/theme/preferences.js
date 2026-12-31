// Small conveniences remembered on this device. Never auth data or personal
// data (security.md): the theme choice and whether the sidebar is open.

// public/theme-init.js reads this key before the app loads; keep them in step.
const THEME_KEY = 'gccc_followup.theme';
export const SIDEBAR_KEY = 'gccc_followup.sidebar';

/** @typedef {'light' | 'dark' | 'system'} ThemeChoice */
export const THEME_CHOICES = Object.freeze(['light', 'dark', 'system']);

/** @returns {ThemeChoice} the saved choice, or 'system' when none is saved or storage is blocked */
export function getThemeChoice() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return THEME_CHOICES.includes(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

/** @param {ThemeChoice} choice */
export function setThemeChoice(choice) {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // The theme still applies for this visit.
  }
}

/** @returns {boolean} whether the sidebar is open (open unless closed before) */
export function getSidebarOpen() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) !== '0';
  } catch {
    return true;
  }
}

/** @param {boolean} open */
export function setSidebarOpen(open) {
  try {
    localStorage.setItem(SIDEBAR_KEY, open ? '1' : '0');
  } catch {
    // Collapsing still works for this visit.
  }
}
