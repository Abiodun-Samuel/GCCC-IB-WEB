import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { loadPreview } from '@/lib/files/squareImage';
import { useChosenPictures } from './useChosenPictures';

// jsdom can't decode pictures: reading them is checked on its own (squareImage.test.js).
vi.mock('@/lib/files/squareImage', async (original) => ({ ...(await original()), loadPreview: vi.fn() }));

const jpeg = (name, size = 4) => new File(['x'.repeat(size)], name, { type: 'image/jpeg' });
/** Each picture read, by its file's name. */
const read = {};

describe('useChosenPictures', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadPreview.mockImplementation(async (file) => {
      read[file.name] = { width: 1280, height: 720, close: vi.fn() };
      return read[file.name];
    });
  });

  test('keeps pictures in order, each drawn from the device, the one made cover first', async () => {
    const createObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    const { result } = renderHook(() => useChosenPictures());
    await act(() => result.current.add(jpeg('hall.jpg')));
    await act(() => result.current.add(jpeg('choir.jpg')));
    act(() => result.current.makeCover(result.current.pictures[1].id));

    expect(result.current.pictures.map((picture) => picture.file.name)).toEqual(['choir.jpg', 'hall.jpg']);
    expect(result.current.pictures.map((picture) => picture.image.bitmap)).toEqual([
      read['choir.jpg'],
      read['hall.jpg'],
    ]);
    // Never a local (blob:) address: the live site's image rules don't allow one.
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  test('takes no seventh picture, even one chosen while another is still being read', async () => {
    const { result } = renderHook(() => useChosenPictures());
    for (const n of [1, 2, 3, 4, 5]) await act(() => result.current.add(jpeg(`${n}.jpg`)));
    let finish;
    loadPreview.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));

    let sixth;
    act(() => {
      sixth = result.current.add(jpeg('6.jpg'));
    });
    await act(() => result.current.add(jpeg('7.jpg')));
    expect(result.current.problem).toBe('The event takes 6 pictures at most.');
    await act(async () => {
      finish({ width: 1280, height: 720, close: vi.fn() });
      await sixth;
    });

    expect(result.current.pictures.map((picture) => picture.file.name)).toEqual([
      '1.jpg',
      '2.jpg',
      '3.jpg',
      '4.jpg',
      '5.jpg',
      '6.jpg',
    ]);
  });

  test('turns away a seventh picture, one of the wrong kind and one it can’t read, saying why', async () => {
    const { result } = renderHook(() => useChosenPictures());
    await act(() => result.current.add(new File(['x'], 'notes.pdf', { type: 'application/pdf' })));
    expect(result.current.problem).toBe('Choose a JPEG, PNG or WebP picture.');

    loadPreview.mockRejectedValueOnce(new DOMException('bad', 'InvalidStateError'));
    await act(() => result.current.add(jpeg('broken.jpg')));
    expect(result.current.problem).toBe('This picture can’t be opened. Choose another.');

    for (const n of [1, 2, 3, 4, 5, 6]) await act(() => result.current.add(jpeg(`${n}.jpg`)));
    expect(result.current.problem).toBeNull();
    await act(() => result.current.add(jpeg('7.jpg')));

    expect(result.current.problem).toBe('The event takes 6 pictures at most.');
    expect(result.current.pictures).toHaveLength(6);
    expect(loadPreview).toHaveBeenCalledTimes(7);
  });

  test('lets a picture go when it is taken out, and every one when the page closes', async () => {
    const { result, unmount } = renderHook(() => useChosenPictures());
    await act(() => result.current.add(jpeg('hall.jpg')));
    await act(() => result.current.add(jpeg('choir.jpg')));

    act(() => result.current.remove(result.current.pictures[0].id));
    expect(read['hall.jpg'].close).toHaveBeenCalled();
    expect(result.current.pictures.map((picture) => picture.file.name)).toEqual(['choir.jpg']);

    unmount();
    expect(read['choir.jpg'].close).toHaveBeenCalled();
  });
});
