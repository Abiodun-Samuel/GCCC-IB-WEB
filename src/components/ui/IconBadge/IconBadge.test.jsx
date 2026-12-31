import { render } from '@testing-library/react';
import { CalendarClock } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { IconBadge } from './IconBadge';

describe('IconBadge', () => {
  test('is decoration: hidden from assistive technology', () => {
    const { container } = render(<IconBadge icon={CalendarClock} />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  test.each([
    ['sm', 'size-9'],
    ['md', 'size-11'],
    ['lg', 'size-14'],
  ])('the %s size', (size, box) => {
    const { container } = render(<IconBadge icon={CalendarClock} size={size} />);
    expect(container.firstChild).toHaveClass(box);
  });

  test('square by default, round on request, in its tone', () => {
    const { container, rerender } = render(<IconBadge icon={CalendarClock} tone="success" />);
    expect(container.firstChild).toHaveClass('rounded-control', 'bg-success-soft', 'text-success-ink');

    rerender(<IconBadge icon={CalendarClock} shape="round" />);
    expect(container.firstChild).toHaveClass('rounded-full');
  });

  test('brand is the blue circle by a card’s title (design A)', () => {
    const { container } = render(<IconBadge icon={CalendarClock} shape="round" tone="brand" />);
    expect(container.firstChild).toHaveClass('rounded-full', 'bg-primary-100', 'text-primary-700');
  });
});
