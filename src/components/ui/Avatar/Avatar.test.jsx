import { fireEvent, render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Avatar, initialsOf } from './Avatar';

describe('Avatar', () => {
  test.each([
    ['Ada Lovelace', 'AL'],
    ['samo', 'S'],
    ['Mary Jane Watson', 'MW'],
    ['  bola   ade  ', 'BA'],
  ])('%s → %s', (name, initials) => {
    expect(initialsOf(name)).toBe(initials);
  });

  test('draws the initials on our blue as decoration: no text node, so a labelled control keeps its name', () => {
    const { container } = render(<Avatar name="Ada Lovelace" />);
    expect(container.firstChild).toHaveAttribute('data-initials', 'AL');
    expect(container.firstChild).toHaveClass('before:content-[attr(data-initials)]');
    expect(container.firstChild).toHaveTextContent('');
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstChild).toHaveClass('from-primary-700', 'to-primary-900', 'rounded-full');
  });

  test('shows the person’s photo when there is one, still as decoration (2C item 19)', () => {
    const { container } = render(<Avatar name="Ada Lovelace" src="https://api.example/avatars/a.webp" size="md" />);
    const img = container.querySelector('img');

    expect(img).toHaveAttribute('src', 'https://api.example/avatars/a.webp');
    expect(img).toHaveAttribute('alt', '');
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstChild).toHaveClass('size-11', 'rounded-full');
  });

  test('falls back to the initials when the photo can’t load', () => {
    const { container } = render(<Avatar name="Ada Lovelace" src="https://api.example/avatars/gone.webp" />);

    fireEvent.error(container.querySelector('img'));

    expect(container.querySelector('img')).toBeNull();
    expect(container.firstChild).toHaveAttribute('data-initials', 'AL');
  });

  test('has a large size for profile pages', () => {
    const { container } = render(<Avatar name="Ada Lovelace" size="lg" />);
    expect(container.firstChild).toHaveClass('size-20');
  });

  test('comes in an extra large size for the person’s page (phase R)', () => {
    const { container } = render(<Avatar name="Ada Lovelace" size="xl" />);
    expect(container.firstChild).toHaveClass('size-24');
  });

  test('can wait to load its photo until it is near the screen, for long lists (phase R)', () => {
    const { container } = render(<Avatar name="Ada Lovelace" src="https://api.example/a.webp" loading="lazy" />);
    expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy');
  });
});
