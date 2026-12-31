import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { aPhoto } from '@/test/fixtures';
import { Photo } from './Photo';

describe('Photo', () => {
  test('keeps its room before it loads, in the sizes the server offers, the chosen part in view', () => {
    render(<Photo photo={aPhoto({ description: 'The choir singing', focus: { x: 20, y: 10 } })} sizes="50vw" />);

    const image = screen.getByRole('img', { name: 'The choir singing' });
    expect(image).toHaveAttribute('width', '1500');
    expect(image).toHaveAttribute('height', '1000');
    expect(image).toHaveAttribute('sizes', '50vw');
    expect(image.getAttribute('srcset')).toMatch(/w_480.* 480w, .*w_1200.* 1200w/);
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveStyle({ objectPosition: '20% 10%' });
  });

  test.each([
    ['first', 'eager', 'high'],
    ['soon', 'eager', 'low'],
    ['near', 'lazy', 'auto'],
  ])('loads %s: %s, at %s priority', (load, loading, fetchPriority) => {
    render(<Photo photo={aPhoto()} sizes="50vw" load={load} />);

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('loading', loading);
    expect(image).toHaveAttribute('fetchpriority', fetchPriority);
  });

  test('one with no description still has words, and a decorative one none', () => {
    const { container, rerender } = render(<Photo photo={aPhoto({ description: null })} sizes="50vw" />);
    expect(screen.getByRole('img', { name: 'A photo from the church' })).toBeInTheDocument();

    rerender(<Photo photo={aPhoto()} sizes="50vw" alt="" />);
    expect(container.querySelector('img')).toHaveAttribute('aria-hidden', 'true');
  });
});
