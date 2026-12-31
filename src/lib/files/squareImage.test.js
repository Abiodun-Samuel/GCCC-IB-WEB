import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  FACE_SIDE,
  FULL_LONGEST,
  MIN_SIDE,
  PREVIEW_LONGEST,
  coverCrop,
  fitWithin,
  loadPhoto,
  loadPreview,
  photoFiles,
  photoProblem,
  squareCrop,
} from './squareImage';

describe('squareCrop', () => {
  test('takes the middle square of a wide photo', () => {
    expect(squareCrop(1200, 800)).toEqual({ x: 200, y: 0, side: 800 });
  });

  test('takes the middle square of a tall photo', () => {
    expect(squareCrop(600, 1000)).toEqual({ x: 0, y: 200, side: 600 });
  });

  test('takes a square photo whole', () => {
    expect(squareCrop(512, 512)).toEqual({ x: 0, y: 0, side: 512 });
  });
});

describe('a person’s photo (phase R)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test('sizes match what the API takes', () => {
    expect({ FACE_SIDE, FULL_LONGEST, MIN_SIDE }).toEqual({
      FACE_SIDE: 320,
      FULL_LONGEST: 1600,
      MIN_SIDE: 320,
    });
  });

  test('fits a big photo within 1,600 pixels, keeping its shape, and never enlarges a small one', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 1000)).toEqual({ width: 800, height: 1000 });
    expect(fitWithin(4001, 3001)).toEqual({ width: 1600, height: 1200 });
  });

  test('says when a photo is too small or too narrow, and nothing when it will do', () => {
    expect(photoProblem(300, 900)).toBe('Choose a photo at least 320 pixels across.');
    expect(photoProblem(6000, 1000)).toBe('This photo is too narrow. Choose another.');
    expect(photoProblem(800, 1000)).toBeNull();
    expect(photoProblem(320, 320)).toBeNull();
  });

  test('turns a phone’s sideways photo the right way up as it reads it', async () => {
    const bitmap = { width: 800, height: 1000, close: vi.fn() };
    const createImageBitmap = vi.fn(async () => bitmap);
    vi.stubGlobal('createImageBitmap', createImageBitmap);
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });

    await expect(loadPhoto(file)).resolves.toBe(bitmap);
    expect(createImageBitmap).toHaveBeenCalledWith(file, { imageOrientation: 'from-image' });
  });

  test('makes the whole photo within 1,600 pixels and the framed face at 320, as WebP', async () => {
    const draws = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function context() {
      const canvas = this;
      return { drawImage: (_source, ...rest) => draws.push([canvas.width, canvas.height, ...rest]) };
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) =>
      done(new Blob(['x'], { type })),
    );

    const { photo, face } = await photoFiles({ width: 4000, height: 3000 }, { x: 100, y: 200, side: 900 });

    expect(draws).toEqual([
      [1600, 1200, 0, 0, 4000, 3000, 0, 0, 1600, 1200],
      [320, 320, 100, 200, 900, 900, 0, 0, 320, 320],
    ]);
    expect([photo.name, photo.type, face.name, face.type]).toEqual([
      'photo.webp',
      'image/webp',
      'face.webp',
      'image/webp',
    ]);
  });
});

describe('an event’s picture shown before it goes up (ADR 0041)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test('crops a picture to fill a box of another shape, from its middle', () => {
    expect(coverCrop(1600, 900, 4, 3)).toEqual({ x: 200, y: 0, width: 1200, height: 900 });
    expect(coverCrop(800, 1000, 16, 9)).toEqual({ x: 0, y: 275, width: 800, height: 450 });
    expect(coverCrop(1600, 1200, 400, 300)).toEqual({ x: 0, y: 0, width: 1600, height: 1200 });
  });

  test('reads a big picture the right way up and keeps it within 1,280 pixels, letting the big one go', async () => {
    const big = { width: 4000, height: 3000, close: vi.fn() };
    const small = { width: 1280, height: 960, close: vi.fn() };
    const createImageBitmap = vi.fn(async (source) => (source instanceof File ? big : small));
    vi.stubGlobal('createImageBitmap', createImageBitmap);
    const draws = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function context() {
      const canvas = this;
      return { drawImage: (source, ...rest) => draws.push([source, canvas.width, canvas.height, ...rest]) };
    });
    const file = new File(['x'], 'hall.jpg', { type: 'image/jpeg' });

    await expect(loadPreview(file)).resolves.toBe(small);

    expect(PREVIEW_LONGEST).toBe(1280);
    expect(createImageBitmap).toHaveBeenCalledWith(file, { imageOrientation: 'from-image' });
    expect(draws).toEqual([[big, 1280, 960, 0, 0, 1280, 960]]);
    expect(big.close).toHaveBeenCalled();
  });

  test('keeps a picture already small enough as it was read', async () => {
    const read = { width: 1200, height: 900, close: vi.fn() };
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => read),
    );

    await expect(loadPreview(new File(['x'], 'hall.png', { type: 'image/png' }))).resolves.toBe(read);
    expect(read.close).not.toHaveBeenCalled();
  });
});
