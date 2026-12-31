/** 'auto' (a jump) when the system asks for reduced motion, else 'smooth'. */
export const scrollBehavior = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

/** What a visitor does to move by themselves, which ends the trip. */
const THEIR_OWN = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

/** The section they asked for, until they move by themselves. */
let destination = null;

/** Ends the trip: they've moved by themselves, or left the homepage. */
export function endTrip() {
  destination = null;
  for (const type of THEIR_OWN) window.removeEventListener(type, endTrip);
}

/**
 * Takes the visitor to a section of the homepage, the one way the header, the
 * hero and the footer do it: a glide (a jump under reduced motion; the page
 * pads for the fixed header, see theme.css), then the focus, so the keyboard
 * and screen readers carry on from there.
 * @param {string} id the section's id
 * @returns {boolean} whether the section is on the page
 */
export function goToSection(id) {
  const section = document.getElementById(id);
  if (!section) return false;
  section.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  if (!section.hasAttribute('tabindex')) section.setAttribute('tabindex', '-1');
  section.focus({ preventScroll: true });
  destination = id;
  for (const type of THEIR_OWN) window.addEventListener(type, endTrip, { passive: true });
  return true;
}

/**
 * The press of a link to a section of the page it's on (`href="#visit"`): the
 * glide and the focus, or the plain link when the section isn't there.
 * @param {string} id the section's id
 * @returns {(event: React.MouseEvent) => void}
 */
export const toSection = (id) => (event) => {
  if (goToSection(id)) event.preventDefault();
};

/**
 * Finishes the trip after a section above has come or gone: the browser glides
 * to where theirs was when they set off, and would leave them short of it.
 * Nothing once they've moved by themselves.
 */
export function finishTrip() {
  if (destination) goToSection(destination);
}
