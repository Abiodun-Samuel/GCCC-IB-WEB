/**
 * "Skip to main content": the first stop for the keyboard, off screen until
 * focused, jumping to the page's `main#main` (the signed-in frame and the homepage).
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="fixed top-0 left-4 z-50 -translate-y-[200%] rounded-control bg-surface px-4 py-3 font-semibold text-ink shadow-lg focus:translate-y-4"
    >
      Skip to main content
    </a>
  );
}
