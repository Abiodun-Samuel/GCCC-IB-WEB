import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { somePhotos } from '@/test/fixtures';
import ImagePanel from './ImagePanel';

afterEach(() => vi.useRealTimers());

const renderPanel = ({ photos = somePhotos(12, 'About'), ...props } = {}) =>
  render(<ImagePanel name="GCCC Ibadan" place="Ibadan, Oyo" photos={photos} {...props} />);
/** The slide counter's number ("01 / 12"). */
const slideIn = (container) => container.querySelector('.tabular-nums').textContent.slice(0, 2);
const thumbnailsIn = (container) => [...container.querySelectorAll('button[aria-current]')];

describe('About’s photo slider', () => {
  test('starts with the dashboard’s first photo and goes on in its order', () => {
    vi.useFakeTimers();
    const { container } = renderPanel();
    expect(slideIn(container)).toBe('01');
    expect(screen.getByRole('img', { name: 'About photo 1' })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(3300));
    expect(slideIn(container)).toBe('02');
    expect(screen.getByRole('img', { name: 'About photo 2' })).toBeInTheDocument();
  });

  test('holds still while the pointer or the keyboard is on it, then moves on again', () => {
    vi.useFakeTimers();
    const { container } = renderPanel();
    const panel = container.firstChild;
    expect(slideIn(container)).toBe('01');

    fireEvent.mouseEnter(panel);
    act(() => vi.advanceTimersByTime(7000));
    expect(slideIn(container)).toBe('01');

    fireEvent.mouseLeave(panel);
    act(() => vi.advanceTimersByTime(3300));
    expect(slideIn(container)).toBe('02');

    fireEvent.focus(panel.querySelector('button'));
    act(() => vi.advanceTimersByTime(7000));
    expect(slideIn(container)).toBe('02');
  });

  test('one photo stands still, with nothing to choose from', () => {
    vi.useFakeTimers();
    const { container } = renderPanel({ photos: somePhotos(1, 'About') });

    act(() => vi.advanceTimersByTime(7000));
    expect(screen.getByRole('img', { name: 'About photo 1' })).toBeInTheDocument();
    expect(thumbnailsIn(container)).toHaveLength(0);
    expect(container.querySelector('.tabular-nums')).toBeNull();
  });

  test('fewer photos after a refresh don’t leave it on one that’s gone', () => {
    vi.useFakeTimers();
    const { container, rerender } = renderPanel({ photos: somePhotos(3, 'About') });
    act(() => vi.advanceTimersByTime(3300));
    act(() => vi.advanceTimersByTime(3300));
    expect(slideIn(container)).toBe('03');

    rerender(<ImagePanel name="GCCC Ibadan" place="Ibadan, Oyo" photos={somePhotos(2, 'About')} />);
    expect(screen.getByRole('img', { name: 'About photo 1' })).toBeInTheDocument();
  });
});

describe('About’s thumbnails', () => {
  test('each is a 48px target, however small its picture, so a finger finds it', () => {
    const { container } = renderPanel();
    const thumbnails = thumbnailsIn(container);

    expect(thumbnails.length).toBeGreaterThan(1);
    for (const thumbnail of thumbnails) expect(thumbnail).toHaveClass('h-12');
  });
});

describe('About without photos', () => {
  test('keeps its frame, name and place, with the church’s logo where they go', () => {
    const { container } = renderPanel({ photos: [], logoUrl: 'https://res.cloudinary.com/demo/image/upload/logo.png' });
    const { container: full } = renderPanel();

    const frameOf = (root) => root.querySelector('[data-about-frame]');
    expect(frameOf(container).className).toBe(frameOf(full).className);
    expect(frameOf(container).querySelector('img')).toHaveAttribute('src', 'https://res.cloudinary.com/demo/image/upload/logo.png');
    expect(within(container).getByText('GCCC Ibadan')).toBeInTheDocument();
    expect(within(container).getByText('Ibadan, Oyo')).toBeInTheDocument();
    expect(thumbnailsIn(container)).toHaveLength(0);
  });

  test('while they load, the same frame waits empty', () => {
    const { container } = renderPanel({ photos: [], loading: true });

    const frame = container.querySelector('[data-about-frame]');
    expect(frame.querySelector('.animate-pulse')).not.toBeNull();
    expect(frame.querySelector('img')).toBeNull();
  });
});
