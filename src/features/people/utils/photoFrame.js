/**
 * Framing a person's face in their photo (phase R, ADR 0054). A frame is a
 * square `{ x, y, side }` in the photo's own pixels, its top-left corner
 * first, and always inside the photo. Zoom is how many times the frame fits
 * across the photo's shorter side: 1 is the whole of it.
 */
export const ZOOM = Object.freeze({ min: 1, max: 5, start: 1.5, step: 0.25 });

/** Arrow keys move the frame by this share of the photo's shorter side. */
const ARROW_STEP = 0.02;

const clampTo = (value, low, high) => Math.min(Math.max(value, low), high);

/** The frame moved back inside the photo, in whole pixels. */
function inside({ x, y, side }, width, height) {
  return {
    x: clampTo(Math.round(x), 0, width - side),
    y: clampTo(Math.round(y), 0, height - side),
    side,
  };
}

/**
 * Where the frame starts: across the middle, a little above centre, where a
 * face usually is in a photo of someone.
 * @param {number} width
 * @param {number} height
 */
export function startFrame(width, height) {
  const exact = Math.min(width, height) / ZOOM.start;
  return inside(
    { x: width / 2 - exact / 2, y: height * 0.4 - exact / 2, side: Math.round(exact) },
    width,
    height,
  );
}

/** @returns {number} how far the frame is zoomed in */
export const zoomOf = (frame, width, height) => Math.min(width, height) / frame.side;

/** The frame at `zoom` (kept within 1 and 5), around the same centre. */
export function zoomTo(frame, zoom, width, height) {
  const side = Math.round(Math.min(width, height) / clampTo(zoom, ZOOM.min, ZOOM.max));
  const centreX = frame.x + frame.side / 2;
  const centreY = frame.y + frame.side / 2;
  return inside({ x: centreX - side / 2, y: centreY - side / 2, side }, width, height);
}

/** The frame moved by `dx` and `dy` photo pixels, never off the photo. */
export const moveBy = (frame, dx, dy, width, height) =>
  inside({ x: frame.x + dx, y: frame.y + dy, side: frame.side }, width, height);

/**
 * The frame after a key: the arrows move it, `+` (or `=`, the same key
 * unshifted) and `-` zoom by a step. Any other key leaves it as it is.
 * @param {{ x: number, y: number, side: number }} frame
 * @param {string} key a KeyboardEvent's `key`
 */
export function nudge(frame, key, width, height) {
  const step = Math.round(Math.min(width, height) * ARROW_STEP);
  // From the nearest step, so whole-pixel rounding never drifts the zoom.
  const zoom = Math.round(zoomOf(frame, width, height) / ZOOM.step) * ZOOM.step;
  switch (key) {
    case 'ArrowLeft':
      return moveBy(frame, -step, 0, width, height);
    case 'ArrowRight':
      return moveBy(frame, step, 0, width, height);
    case 'ArrowUp':
      return moveBy(frame, 0, -step, width, height);
    case 'ArrowDown':
      return moveBy(frame, 0, step, width, height);
    case '+':
    case '=':
      return zoomTo(frame, zoom + ZOOM.step, width, height);
    case '-':
      return zoomTo(frame, zoom - ZOOM.step, width, height);
    default:
      return frame;
  }
}
