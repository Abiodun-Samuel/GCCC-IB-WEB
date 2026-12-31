import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { CONTROL_HEIGHT, TOUCH_HEIGHT } from '../controlSize';
import { Button } from './Button';

describe('Button', () => {
  test('is a button with its name, type "button" by default, and merges className', () => {
    render(<Button className="extra">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('extra');
  });

  test('while loading it is busy, disabled and ignores clicks', async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test('keeps its name for screen readers while loading: the words fade, they aren\u2019t hidden', () => {
    render(<Button loading>Fetch now</Button>);
    // visibility: hidden (Tailwind's invisible) would take the words, and so the name, out of the accessibility tree.
    expect(screen.getByText('Fetch now')).not.toHaveClass('invisible');
    expect(screen.getByText('Fetch now')).toHaveClass('opacity-0');
  });

  test('works from the keyboard', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    screen.getByRole('button').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  test.each([
    ['primary', ['bg-action', 'text-on-action', 'hover:bg-action-hover']],
    ['secondary', ['border-line-strong', 'bg-surface', 'text-ink', 'hover:bg-surface-muted']],
    ['soft', ['bg-accent-soft', 'text-accent']],
    ['ghost', ['text-accent', 'hover:bg-accent-soft']],
    ['danger', ['bg-danger-solid', 'text-on-solid']],
  ])('the %s variant uses the theme tokens, so it works in light and dark', (variant, classes) => {
    render(<Button variant={variant}>Go</Button>);
    expect(screen.getByRole('button')).toHaveClass(...classes);
  });

  test.each([
    ['md', [CONTROL_HEIGHT.md, 'px-4.5', 'text-control']],
    ['sm', [CONTROL_HEIGHT.sm, 'px-3.5', 'text-ui']],
    ['xs', [CONTROL_HEIGHT.xs, 'px-3', 'text-ui']],
  ])('the %s size takes its height from controlSize.js, and the full tap target on touch screens', (size, classes) => {
    render(<Button size={size}>Go</Button>);
    expect(screen.getByRole('button')).toHaveClass(...classes, TOUCH_HEIGHT);
  });

  test('its focus ring sits close: 2px, 1px from the edge', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button')).toHaveClass('focus-visible:ring-2', 'focus-visible:ring-offset-1');
    expect(screen.getByRole('button')).not.toHaveClass('focus-visible:ring-offset-2');
  });

  test('lifts on hover and presses in, smoothly, but not when reduced motion is asked for', () => {
    render(<Button>Go</Button>);
    const button = screen.getByRole('button');
    // Tailwind v4 moves with the `translate` and `scale` properties, not `transform`,
    // so those are what the transition animates.
    expect(button).toHaveClass(
      'transition-[background-color,border-color,color,box-shadow,translate,scale]',
      'motion-safe:hover:-translate-y-px',
      'motion-safe:active:scale-[0.97]',
    );
    expect(button.className).not.toMatch(/(^|\s)(hover:-translate-y-px|active:scale-\[0\.97\])/);
  });
});
