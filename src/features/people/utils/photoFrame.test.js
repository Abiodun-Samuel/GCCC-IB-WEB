import { describe, expect, test } from 'vitest';
import { ZOOM, moveBy, nudge, startFrame, zoomOf, zoomTo } from './photoFrame';

describe('framing a face (phase R)', () => {
  test('zooms from 1 to 5 in quarters, starting at 1.5', () => {
    expect(ZOOM).toEqual({ min: 1, max: 5, start: 1.5, step: 0.25 });
  });

  test('starts with the frame across the middle, a little above centre, where faces usually are', () => {
    expect(startFrame(800, 1000)).toEqual({ x: 133, y: 133, side: 533 });
    expect(zoomOf(startFrame(800, 1000), 800, 1000)).toBeCloseTo(1.5, 2);
  });

  test('keeps the start frame inside a wide photo', () => {
    const frame = startFrame(1600, 400);
    expect(frame.side).toBe(267);
    expect(frame.y).toBeGreaterThanOrEqual(0);
    expect(frame.y + frame.side).toBeLessThanOrEqual(400);
  });

  test('never moves the frame off the photo', () => {
    const frame = startFrame(800, 1000);
    expect(moveBy(frame, -5000, -5000, 800, 1000)).toEqual({ x: 0, y: 0, side: 533 });
    expect(moveBy(frame, 5000, 5000, 800, 1000)).toEqual({ x: 267, y: 467, side: 533 });
    expect(moveBy(frame, 10, -20, 800, 1000)).toEqual({ x: 143, y: 113, side: 533 });
  });

  test('zooms around the frame’s centre, within 1 and 5', () => {
    const frame = { x: 200, y: 300, side: 400 };
    expect(zoomTo(frame, 5, 800, 1000)).toEqual({ x: 320, y: 420, side: 160 });
    expect(zoomTo(frame, 9, 800, 1000).side).toBe(160);
    expect(zoomTo(frame, 1, 800, 1000)).toEqual({ x: 0, y: 100, side: 800 });
    expect(zoomTo(frame, 0.2, 800, 1000).side).toBe(800);
  });

  test('moves with the arrow keys by 2% of the shorter side, and zooms with + and -', () => {
    const frame = { x: 200, y: 300, side: 400 };
    expect(nudge(frame, 'ArrowRight', 800, 1000)).toEqual({ x: 216, y: 300, side: 400 });
    expect(nudge(frame, 'ArrowLeft', 800, 1000)).toEqual({ x: 184, y: 300, side: 400 });
    expect(nudge(frame, 'ArrowUp', 800, 1000)).toEqual({ x: 200, y: 284, side: 400 });
    expect(nudge(frame, 'ArrowDown', 800, 1000)).toEqual({ x: 200, y: 316, side: 400 });
    expect(zoomOf(nudge(frame, '+', 800, 1000), 800, 1000)).toBeCloseTo(2.25, 2);
    expect(zoomOf(nudge(frame, '=', 800, 1000), 800, 1000)).toBeCloseTo(2.25, 2);
    expect(zoomOf(nudge(frame, '-', 800, 1000), 800, 1000)).toBeCloseTo(1.75, 2);
  });

  test('leaves the frame as it is for any other key', () => {
    const frame = { x: 200, y: 300, side: 400 };
    expect(nudge(frame, 'Enter', 800, 1000)).toBe(frame);
    expect(nudge(frame, 'a', 800, 1000)).toBe(frame);
  });
});
