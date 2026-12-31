import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { BrandMark } from './BrandMark';

const DEFAULT_MARK = '/images/logo/gccc.png';
/** A logo no other test has shown: one already downloaded needs no placeholder. */
let logos = 0;
const aLogo = () => `https://res.cloudinary.com/demo/image/upload/v1/logo-${(logos += 1)}`;
const placeholder = () => document.querySelector('[data-logo-skeleton]');

describe('BrandMark', () => {
  test('without a logo, shows the GCCC mark named for the church, in WebP with a PNG fallback (phase A)', () => {
    const { container } = render(<BrandMark name="GCCC Ojodu" />);

    const img = screen.getByRole('img', { name: 'GCCC Ojodu logo' });
    expect(img).toHaveAttribute('src', DEFAULT_MARK);
    expect(img).toHaveAttribute('width');
    expect(img).toHaveAttribute('height');
    expect(container.querySelector('source')).toHaveAttribute('srcset', '/images/logo/gccc.webp');
    expect(container.querySelector('source')).toHaveAttribute('type', 'image/webp');
    expect(placeholder()).toBeNull();
  });

  test('with a logo, shows the church’s logo named for the church', () => {
    const logo = aLogo();
    render(<BrandMark name="GCCC Ojodu" logoUrl={logo} />);

    const img = screen.getByRole('img', { name: 'GCCC Ojodu logo' });
    expect(img).toHaveAttribute('src', logo);
    expect(img).toHaveAttribute('height');
  });

  test('comes in a small size for headers and a medium size for the public pages', () => {
    render(
      <>
        <BrandMark name="A" size="sm" />
        <BrandMark name="B" size="md" />
      </>,
    );

    const [small, medium] = screen.getAllByRole('img', { name: /logo$/ });
    expect(Number(small.getAttribute('height'))).toBeLessThan(Number(medium.getAttribute('height')));
  });

  test('passes className to the tile', () => {
    const { container } = render(<BrandMark name="A" className="mx-auto" />);

    expect(container.firstElementChild).toHaveClass('mx-auto', 'bg-white');
  });
});

// Owner, 2026-12-30: "flickering when church logo changes from the default logo to the church logo".
describe('BrandMark while the logo is on its way', () => {
  test('until it’s known which logo, a block of its height on the same tile: never the default mark first', () => {
    const { container } = render(<BrandMark name="GCCC Ibadan" size="sm" className="mx-auto" loading />);

    expect(document.querySelector('img')).toBeNull();
    expect(placeholder()).toHaveClass('h-7');
    expect(placeholder().firstElementChild).toHaveClass('animate-pulse');
    // Named, so a link around it still says where it goes.
    expect(screen.getByRole('img', { name: 'GCCC Ibadan logo' })).toBe(placeholder());
    expect(container.firstElementChild).toHaveClass('mx-auto', 'bg-white', 'p-1');
  });

  test('until its picture is in, the block stays and the picture takes no room; then only the picture', () => {
    render(<BrandMark name="GCCC Ibadan" logoUrl={aLogo()} size="sm" />);

    const logo = document.querySelector('img');
    expect(placeholder()).toHaveAttribute('aria-hidden', 'true');
    expect(placeholder()).toHaveClass('h-7');
    expect(logo).toHaveClass('absolute', 'opacity-0');
    expect(screen.getAllByRole('img', { name: 'GCCC Ibadan logo' })).toEqual([logo]);

    fireEvent.load(logo);
    expect(placeholder()).toBeNull();
    // The same picture, so it isn't fetched twice.
    expect(document.querySelector('img')).toBe(logo);
    expect(logo).toHaveClass('h-7', 'object-contain');
    expect(logo).not.toHaveClass('opacity-0');
  });

  test('one already shown is there at once wherever else it’s drawn', () => {
    const logo = aLogo();
    const { unmount } = render(<BrandMark name="GCCC Ibadan" logoUrl={logo} />);
    fireEvent.load(document.querySelector('img'));
    unmount();

    render(<BrandMark name="GCCC Ibadan" logoUrl={logo} size="sm" />);
    expect(placeholder()).toBeNull();
    expect(document.querySelector('img')).not.toHaveClass('opacity-0');
  });

  test('one that can’t be fetched gives way to the default mark', () => {
    render(<BrandMark name="GCCC Ibadan" logoUrl={aLogo()} />);

    fireEvent.error(document.querySelector('img'));
    expect(placeholder()).toBeNull();
    expect(screen.getByRole('img', { name: 'GCCC Ibadan logo' })).toHaveAttribute('src', DEFAULT_MARK);
  });

  test('a new logo gets its own turn, even after one that failed', () => {
    const { rerender } = render(<BrandMark name="GCCC Ibadan" logoUrl={aLogo()} />);
    fireEvent.error(document.querySelector('img'));

    const next = aLogo();
    rerender(<BrandMark name="GCCC Ibadan" logoUrl={next} />);
    expect(placeholder()).not.toBeNull();
    expect(document.querySelector('img')).toHaveAttribute('src', next);
  });
});
