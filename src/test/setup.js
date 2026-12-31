import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { createElement } from 'react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { server } from './server';

// findBy and waitFor wait up to 3s (Testing Library's default is 1s). With
// every test file running in parallel, a file's first render can take over a
// second on its own; the assertions are unchanged, and a real failure still
// fails, just after 3s.
configure({ asyncUtilTimeout: 3000 });

// jsdom has no canvas, so Chart.js can't draw (phase G): every chart is its image, named by its
// summary. ChartFigure's own tests look at what the chart is given.
vi.mock('@/components/ui/ChartFigure/ChartCanvas', () => ({
  default: ({ summary }) => createElement('div', { role: 'img', 'aria-label': summary }),
}));

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());

// jsdom lays nothing out, so it has no geometry for text ranges or points.
// The rich-text editor (ProseMirror) asks for it to scroll to the cursor and
// to place a click; empty boxes stand in, as for anything off screen.
Range.prototype.getClientRects ??= () => [];
Range.prototype.getBoundingClientRect ??= () => new DOMRect(0, 0, 0, 0);
document.elementFromPoint ??= () => null;

// jsdom has no scrolling: every new page asks for its top (app/router/RouteRoot).
window.scrollTo = () => {};
// …and the homepage takes visitors to its sections (goToSection).
Element.prototype.scrollIntoView ??= () => {};

// Browser APIs jsdom doesn't have, for the restored homepage (phase H):
// framer-motion watches for elements coming into view (nothing ever does
// here, so the globe never loads), the globe watches its size, and the photo
// wall asks the screen's width. A test can still stub matchMedia itself.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
window.matchMedia ??= (media) => ({
  media,
  matches: false,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
});
