import { render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { EventCover } from './EventCover';

/** Watches sizes the way a browser does: once at the start, and again on `resize()`. */
function watchSizes() {
  const watching = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        watching.push(this);
        this.callback([]);
      }
      disconnect() {
        watching.splice(watching.indexOf(this), 1);
      }
    },
  );
  return { resize: () => watching.forEach((observer) => observer.callback([])), watching };
}

/** Each picture drawn, with the canvas's size when it was. */
function recordDraws() {
  const draws = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function context() {
    const canvas = this;
    return { drawImage: (source, ...rest) => draws.push([source, canvas.width, canvas.height, ...rest]) };
  });
  return draws;
}

const boxOf = (width, height) =>
  vi
    .spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, width, height));

describe('a picture chosen on the device, before it goes up (ADR 0041)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test('is drawn to fill its box, sharp on the screen, and never from a local address', () => {
    const { resize } = watchSizes();
    const draws = recordDraws();
    boxOf(240, 180);
    vi.stubGlobal('devicePixelRatio', 2);
    const bitmap = { width: 1280, height: 720 };

    const { container } = render(
      <EventCover image={{ bitmap }} sizes="15rem" className="aspect-[4/3] w-full" />,
    );

    // Decoration beside the event's words, like a saved picture (alt="").
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('img')).toBeNull();
    // 4:3 from the middle of a 16:9 picture, at twice the box's size.
    expect(draws).toEqual([[bitmap, 480, 360, 160, 0, 960, 720, 0, 0, 480, 360]]);

    boxOf(320, 240);
    resize();
    expect(draws.at(-1)).toEqual([bitmap, 640, 480, 160, 0, 960, 720, 0, 0, 640, 480]);
  });

  test('draws nothing while it has no size, and stops watching once gone', () => {
    const { watching } = watchSizes();
    const draws = recordDraws();
    boxOf(0, 0);

    const { unmount } = render(<EventCover image={{ bitmap: { width: 1280, height: 720 } }} sizes="15rem" />);
    expect(draws).toEqual([]);

    unmount();
    expect(watching).toEqual([]);
  });
});
