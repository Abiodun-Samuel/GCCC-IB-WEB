import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/api/errors';
import { droppedPhotos, readyToUpload, uploadProblem } from './photoUpload';

const MB = 1024 * 1024;

/** A file that says it's `size` bytes without holding them. */
function aFile(name, { type = 'image/jpeg', size = MB } = {}) {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

/** The photo the browser reads from any file, and what's drawn from it. */
function readsAs(width, height) {
  const bitmap = { width, height, close: vi.fn() };
  vi.stubGlobal('createImageBitmap', vi.fn(async () => bitmap));
  const sizes = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ drawImage: () => {} }));
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function toBlob(done, type) {
    sizes.push([this.width, this.height]);
    done(new Blob(['small'], { type }));
  });
  return { bitmap, sizes };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a photo made ready to go up', () => {
  test('one that’s small enough goes as it is', async () => {
    const { bitmap, sizes } = readsAs(2560, 1700);
    const file = aFile('01 Choir.jpg', { size: 5 * MB });

    expect(await readyToUpload(file)).toBe(file);
    expect(sizes).toEqual([]);
    expect(bitmap.close).toHaveBeenCalled();
  });

  test.each([
    ['too many pixels', [6000, 4000], MB, [2560, 1707]],
    ['more than 5 MB', [2000, 3000], 5 * MB + 1, [1707, 2560]],
    ['more than 5 MB but few pixels', [2400, 1600], 9 * MB, [2400, 1600]],
  ])('%s: it’s made smaller first, its shape kept', async (_, [width, height], size, drawn) => {
    const { bitmap, sizes } = readsAs(width, height);

    const ready = await readyToUpload(aFile('01 Choir.jpg', { size }));

    expect(ready.type).toBe('image/webp');
    expect(sizes).toEqual([drawn]);
    expect(bitmap.close).toHaveBeenCalled();
  });

  test('another kind of file, or one that can’t be read, says so', async () => {
    readsAs(100, 100);
    await expect(readyToUpload(aFile('notes.pdf', { type: 'application/pdf' }))).rejects.toThrow('Not a JPEG, PNG or WebP photo.');
    await expect(readyToUpload(aFile('phone.heic', { type: 'image/heic' }))).rejects.toThrow('Not a JPEG, PNG or WebP photo.');

    vi.stubGlobal('createImageBitmap', vi.fn(async () => Promise.reject(new DOMException('no', 'InvalidStateError'))));
    await expect(readyToUpload(aFile('broken.jpg'))).rejects.toThrow('This photo couldn’t be read. The file may be damaged.');
  });
});

describe('why a photo wasn’t added', () => {
  test('the server’s own words about the photo, which trying again won’t change', () => {
    const full = new ApiError(422, { message: 'The given data was invalid.', errors: { image: ['The gallery has 200 photos at most. Delete one first.'] } });

    expect(uploadProblem(full)).toEqual({ reason: 'The gallery has 200 photos at most. Delete one first.', canRetry: false });
    expect(uploadProblem(new ApiError(422, { message: 'That picture can’t be read.', code: 'unreadable_picture' }))).toEqual({
      reason: 'That picture can’t be read.',
      canRetry: false,
    });
  });

  test('the connection or the server: it can go again', () => {
    expect(uploadProblem(new NetworkError('offline'))).toEqual({ reason: 'You’re offline. Check your connection and try again.', canRetry: true });
    expect(uploadProblem(new ApiError(503, { message: 'The photo couldn’t be saved. Try again in a moment.' })).canRetry).toBe(true);
    expect(uploadProblem(new ApiError(429, {}, { retryAfter: 120 }))).toEqual({ reason: 'Too many attempts. Try again in 2 minutes.', canRetry: true });
  });

  test('a file that won’t do says why, and nothing unexpected is shown', async () => {
    const wrong = await readyToUpload(aFile('notes.pdf', { type: 'application/pdf' })).catch((error) => error);

    expect(uploadProblem(wrong)).toEqual({ reason: 'Not a JPEG, PNG or WebP photo.', canRetry: false });
    expect(uploadProblem(new TypeError('x is undefined'))).toEqual({ reason: 'Something went wrong.', canRetry: true });
  });
});

describe('what’s dropped on the page', () => {
  const file = (name) => ({ kind: 'file', name, getFile: async () => aFile(name) });
  const folder = (name, entries) => ({
    kind: 'directory',
    name,
    async *getEntries() {
      yield* entries;
    },
  });

  test('photos, and those inside a folder and the folders in it', async () => {
    const files = await droppedPhotos([file('a.jpg'), folder('gallery', [file('b.jpg'), folder('more', [file('c.jpg')])]), { kind: 'text' }]);

    expect(files.map(({ name }) => name)).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
  });

  test('a folder’s hidden files (.DS_Store, Thumbs.db) are left out quietly', async () => {
    const files = await droppedPhotos([folder('gallery', [file('.DS_Store'), file('Thumbs.db'), file('desktop.ini'), file('b.jpg')])]);

    expect(files.map(({ name }) => name)).toEqual(['b.jpg']);
  });
});
