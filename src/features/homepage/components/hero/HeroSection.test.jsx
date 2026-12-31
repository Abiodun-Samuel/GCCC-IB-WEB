import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { somePhotos } from '@/test/fixtures';
import { mockViewport } from '@/test/matchMedia';
import HeroSection from './HeroSection';

// The hero (owner, 2026-12-11): photos that come to life, icons on its two
// ways in, its words centred on phones, and no line where it meets About.
const church = { address: '13 Ayo Oluwole Street', city: 'Ibadan', contact_phone: '+2347068727719', country_code: 'NG' };
const renderHero = ({ photos = somePhotos(12, 'Hero'), ...props } = {}) =>
  render(<HeroSection church={church} name="GCCC Ibadan" photos={photos} {...props} />);

afterEach(() => vi.unstubAllGlobals());

describe('HeroSection', () => {
  test('the photos drift in columns: each column holds its photos twice, the copies hidden from screen readers', () => {
    const { container } = renderHero();

    const collage = container.querySelector('[data-hero-collage]');
    expect(collage).toHaveAttribute('data-scrolls');
    const columns = collage.querySelectorAll('[data-hero-column]');
    expect(columns).toHaveLength(3);
    for (const column of columns) {
      const track = column.querySelector('[data-hero-track]');
      expect(track.className).toMatch(/animate-drift-(?:up|down)/);
      expect(track).toHaveClass('motion-reduce:animate-none');
      // Twice through, so moving by half of it starts again without a seam.
      const shown = [...track.querySelectorAll('img')].map((image) => image.getAttribute('src'));
      expect(shown.slice(shown.length / 2)).toEqual(shown.slice(0, shown.length / 2));
    }
    const images = [...collage.querySelectorAll('img')];
    const named = images.filter((image) => image.getAttribute('aria-hidden') !== 'true').map((image) => image.getAttribute('alt'));
    expect(named).toEqual(somePhotos(12, 'Hero').map((photo) => photo.description));
    expect(images.filter((image) => image.getAttribute('aria-hidden') === 'true').every((image) => image.getAttribute('alt') === '')).toBe(true);
  });

  test('its photos load before they drift into view, the first ahead of the rest, and not a column a phone doesn’t show', () => {
    const screenSize = mockViewport(1440);
    const { container } = renderHero();
    const loadingOf = () =>
      [...container.querySelectorAll('[data-hero-column]')].map((column) => new Set([...column.querySelectorAll('img')].map((image) => image.getAttribute('loading'))));

    expect(loadingOf()).toEqual([new Set(['eager']), new Set(['eager']), new Set(['eager'])]);
    const priorities = [...container.querySelectorAll('[data-hero-collage] img')].map((image) => image.getAttribute('fetchpriority'));
    expect(priorities.filter((priority) => priority === 'high')).toHaveLength(1);
    expect(priorities.filter((priority) => priority === 'low')).toHaveLength(priorities.length - 1);

    act(() => screenSize.setWidth(390));
    expect(loadingOf()).toEqual([new Set(['eager']), new Set(['eager']), new Set(['lazy'])]);
  });

  test('more photos drift for longer, at the same pace', () => {
    const portraits = (count) => somePhotos(count, 'Hero').map((photo) => ({ ...photo, width: 900, height: 1200 }));
    const { container } = renderHero({ photos: portraits(24) });
    const { container: fewer } = renderHero({ photos: portraits(12) });
    const secondsOf = (root) => Number.parseFloat(root.querySelector('[data-hero-track]').style.animationDuration);

    expect(secondsOf(container)).toBe(secondsOf(fewer) * 2);
  });

  test('with no photos it keeps its layout, each tile carrying the church’s logo', () => {
    const { container } = renderHero({ photos: [], logoUrl: 'https://res.cloudinary.com/demo/image/upload/logo.png' });

    const columns = container.querySelectorAll('[data-hero-column]');
    expect(columns).toHaveLength(3);
    const collage = container.querySelector('[data-hero-collage]');
    const logos = [...collage.querySelectorAll('img')];
    expect(logos.length).toBeGreaterThanOrEqual(12);
    expect(logos.every((logo) => logo.src === 'https://res.cloudinary.com/demo/image/upload/logo.png')).toBe(true);
    // Decoration: the header already has the logo, named.
    expect(within(collage).queryByRole('img')).not.toBeInTheDocument();
  });

  test('while the photos load, the same frame and columns wait, with nothing in the tiles', () => {
    const { container: loading } = renderHero({ photos: [], photosLoading: true });
    const { container: loaded } = renderHero();
    const frameOf = (root) => root.querySelector('[data-hero-collage]').className;
    const columnsOf = (root) => [...root.querySelectorAll('[data-hero-column]')].map((column) => column.className);

    expect(frameOf(loading)).toBe(frameOf(loaded));
    expect(columnsOf(loading)).toEqual(columnsOf(loaded));
    expect(loading.querySelector('[data-hero-collage] img')).toBeNull();
    expect(loading.querySelector('[data-hero-collage] .animate-pulse')).not.toBeNull();
  });

  test('its two ways in carry icons, their names unchanged', () => {
    renderHero();

    for (const name of ['Join Our Community', 'Who We Are']) {
      const link = screen.getByRole('link', { name });
      expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    }
  });

  test('on phones its words, facts and ways in are centred', () => {
    const { container } = renderHero();

    expect(container.querySelector('[data-hero-intro]')).toHaveClass('text-center', 'lg:text-left');
    expect(screen.getByRole('link', { name: 'Join Our Community' }).parentElement).toHaveClass('justify-center', 'lg:justify-start');
    expect(within(container.querySelector('[data-hero-intro]')).getByRole('list')).toHaveClass('mx-auto', 'lg:mx-0');
  });

  test('a long address is cut short in its own column, so the phone number beside it is whole', () => {
    const { container } = renderHero();

    const facts = within(container.querySelector('[data-hero-intro]')).getByRole('list');
    // The columns may shrink to nothing, so neither line can push past the card; the phone's takes the room it needs.
    expect(facts).toHaveClass('grid-cols-1', 'sm:grid-cols-[minmax(0,1fr)_auto]');
    expect(screen.getByText('0706 872 7719')).toHaveClass('truncate');
    expect(screen.getByText('13 Ayo Oluwole Street')).toHaveAttribute('title', '13 Ayo Oluwole Street');
  });

  test('it meets About without a line', () => {
    const { container } = renderHero();

    expect(container.querySelector('[class*="via-(--hg-line)"]')).toBeNull();
  });

  test('anyone can pause the moving photos and glows, by touch or keyboard (WCAG 2.2.2)', async () => {
    const { container } = renderHero();
    const pause = screen.getByRole('button', { name: 'Pause the moving photos' });
    expect(pause).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(pause);

    expect(pause).toHaveAttribute('aria-pressed', 'true');
    for (const track of container.querySelectorAll('[data-hero-track]')) {
      expect(track).toHaveClass('[animation-play-state:paused]');
    }
    expect(container.querySelector('[data-hero-glows]')).toHaveClass('[&_*]:[animation-play-state:paused]');
  });
});
