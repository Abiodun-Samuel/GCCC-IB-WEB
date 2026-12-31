import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { somePhotos } from '@/test/fixtures';
import { mockViewport } from '@/test/matchMedia';
import { PhotoWall, PhotoWallSkeleton } from './PhotoWall';

afterEach(() => vi.unstubAllGlobals());

const wallOn = (container) => container.querySelector('[data-photo-wall]');
const rowsOn = (container) => container.querySelectorAll('[data-photo-row]');

describe('PhotoWall', () => {
  test('lists the photos in order, each a button named for what it shows', async () => {
    const onOpen = vi.fn();
    const photos = somePhotos(12);
    render(<PhotoWall photos={photos} label="Photos" onOpen={onOpen} />);

    const names = within(screen.getByRole('list', { name: 'Photos' })).getAllByRole('button').map((tile) => tile.getAttribute('aria-label'));
    expect(names).toEqual(photos.slice(0, names.length).map((photo) => photo.description));

    await userEvent.click(screen.getByRole('button', { name: 'Gallery photo 2' }));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(photos[1].id);
  });

  test('a photo with no description is still a named button, and shows no words over it', () => {
    render(<PhotoWall photos={[{ ...somePhotos(1)[0], description: null }]} label="Photos" onOpen={() => {}} />);

    const tile = screen.getByRole('button', { name: 'A photo from the church' });
    expect(tile).toHaveTextContent('');
  });

  test.each([390, 800, 1440])('at %ipx its placeholder has the same size and as many rows', (width) => {
    mockViewport(width);
    const { container: loaded } = render(<PhotoWall photos={somePhotos(12)} label="Photos" onOpen={() => {}} />);
    const { container: loading } = render(<PhotoWallSkeleton />);

    expect(wallOn(loading)).toHaveAttribute('aria-hidden', 'true');
    expect(wallOn(loading).style.aspectRatio).not.toBe('');
    expect(wallOn(loading).style.aspectRatio).toBe(wallOn(loaded).style.aspectRatio);
    expect(wallOn(loading).className).toBe(wallOn(loaded).className);
    expect(rowsOn(loading)).toHaveLength(rowsOn(loaded).length);
  });

  test.each([390, 1440])('at %ipx the rows share all of its height, and the tiles all of their row', (width) => {
    mockViewport(width);
    const portrait = { ...somePhotos(1)[0], width: 900, height: 1200 };
    const sharesOf = (parent) => [...parent.children].reduce((sum, child) => sum + Number(child.style.flexGrow), 0);
    // Shares that add up to less than 1 fill only that much of the room (CSS flexbox).
    for (const photos of [somePhotos(12), [portrait]]) {
      const { container } = render(<PhotoWall photos={photos} label="Photos" onOpen={() => {}} />);
      if (wallOn(container).style.aspectRatio) expect(sharesOf(wallOn(container))).toBeGreaterThanOrEqual(1);
      for (const row of rowsOn(container)) expect(sharesOf(row)).toBeGreaterThanOrEqual(1);
    }
    const { container: loading } = render(<PhotoWallSkeleton />);
    expect(sharesOf(wallOn(loading))).toBeGreaterThanOrEqual(1);
  });

  test('flowing, it shows every photo, at their own heights', () => {
    const { container } = render(<PhotoWall photos={somePhotos(30)} label="Photos" flowing onOpen={() => {}} />);

    expect(screen.getAllByRole('button')).toHaveLength(30);
    expect(wallOn(container).style.aspectRatio).toBe('');
    for (const row of rowsOn(container)) expect(row.style.aspectRatio).not.toBe('');
  });

  test('each photo asks for a copy no larger than its place', () => {
    mockViewport(1440);
    const { container } = render(<PhotoWall photos={somePhotos(12)} label="Photos" onOpen={() => {}} />);

    for (const row of rowsOn(container)) {
      const shares = [...row.querySelectorAll('img')].map((image) => Number.parseInt(image.getAttribute('sizes'), 10));
      const total = shares.reduce((sum, share) => sum + share, 0);
      expect(total).toBeGreaterThanOrEqual(100);
      expect(total).toBeLessThan(100 + shares.length + 1);
    }
  });
});
