import { act, render, waitFor } from '@testing-library/react';
import { useEffect, useImperativeHandle } from 'react';
import { expect, test, vi } from 'vitest';

// Its own file: the globe checks for WebGL once per page load.
vi.stubGlobal('WebGLRenderingContext', function WebGLRenderingContext() {});
HTMLCanvasElement.prototype.getContext = () => ({});
// jsdom lays nothing out, and the globe is drawn only once its box has a width.
Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 400 });

/** IntersectionObserver whose observed elements come and go when the test says so. */
const observers = [];
vi.stubGlobal(
  'IntersectionObserver',
  class {
    constructor(callback) {
      this.callback = callback;
      this.elements = [];
      observers.push(this);
    }
    observe(element) {
      this.elements.push(element);
    }
    unobserve() {}
    disconnect() {}
  },
);
const scrollIt = (isIntersecting) =>
  act(() => {
    for (const { callback, elements } of observers) callback(elements.map((target) => ({ target, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 })));
  });

/** three.js and its globe, for what matters here: whether it's drawing. */
const drawing = vi.hoisted(() => ({ on: true }));
vi.mock('react-globe.gl', () => ({
  default: function Globe({ ref, onGlobeReady }) {
    useImperativeHandle(ref, () => ({
      controls: () => ({}),
      pointOfView: () => {},
      pauseAnimation: () => {
        drawing.on = false;
      },
      resumeAnimation: () => {
        drawing.on = true;
      },
    }));
    useEffect(() => onGlobeReady(), [onGlobeReady]);
    return <div data-testid="globe" />;
  },
}));

test('the globe is drawn only while it’s on the screen: it’s under every page, and would go on using the battery', async () => {
  const { default: LiveGlobe } = await import('./LiveGlobe');
  const { findByTestId } = render(<LiveGlobe name="GCCC Ibadan" place="Ibadan, Oyo" />);
  await findByTestId('globe');

  // Loaded a little before it's reached: nothing to draw yet.
  await waitFor(() => expect(drawing.on).toBe(false));
  await scrollIt(true);
  expect(drawing.on).toBe(true);
  await scrollIt(false);
  expect(drawing.on).toBe(false);
  await scrollIt(true);
  expect(drawing.on).toBe(true);
});
