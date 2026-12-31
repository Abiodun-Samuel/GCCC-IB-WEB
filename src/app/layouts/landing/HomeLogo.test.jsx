import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { HomeLogo } from './HomeLogo';

const placeholder = () => document.querySelector('[data-logo-skeleton]');

describe('HomeLogo', () => {
  test('until a logo is uploaded, the GCCC mark fits the header like the logo would (56px with its tile)', () => {
    render(<HomeLogo name="GCCC Ibadan" logoUrl={null} className="h-14" />);

    const mark = screen.getByRole('img', { name: 'GCCC Ibadan logo' });
    expect(mark).toHaveClass('h-12');
    expect(mark.closest('span')).toHaveClass('p-1');
  });

  test('the church’s own logo takes the size it is given, and gives way to the header’s controls on a small phone', () => {
    render(<HomeLogo name="GCCC Ibadan" logoUrl="https://res.cloudinary.com/demo/logo.png" className="h-14" />);

    const logo = screen.getByRole('img', { name: 'GCCC Ibadan logo' });
    fireEvent.load(logo);
    expect(logo).toHaveClass('h-14', 'max-w-full', 'object-contain');
    expect(placeholder()).toBeNull();
  });

  test('until it’s known, or its picture is in, a block of the same height holds its place: never the GCCC mark first', () => {
    const { rerender } = render(<HomeLogo name="GCCC Ibadan" logoUrl={null} loading className="h-14" />);
    expect(document.querySelector('img')).toBeNull();
    expect(placeholder()).toHaveClass('h-14', 'max-w-full');
    expect(placeholder()).toHaveAccessibleName('GCCC Ibadan logo');

    rerender(<HomeLogo name="GCCC Ibadan" logoUrl="https://res.cloudinary.com/demo/new-logo.png" className="h-14" />);
    expect(placeholder()).toHaveClass('h-14', 'max-w-full');
    expect(document.querySelector('img')).toHaveClass('absolute', 'opacity-0');
  });

  test('a logo that can’t be fetched gives way to the GCCC mark', () => {
    render(<HomeLogo name="GCCC Ibadan" logoUrl="https://res.cloudinary.com/demo/gone.png" className="h-14" />);

    fireEvent.error(document.querySelector('img'));
    expect(screen.getByRole('img', { name: 'GCCC Ibadan logo' })).toHaveAttribute('src', '/images/logo/gccc.png');
  });
});
