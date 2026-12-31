import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Greeting } from './Greeting';

afterEach(() => vi.useRealTimers());

describe('Greeting', () => {
  test('greets by first name for the time of day, as the page’s heading', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 1, 8, 15));
    render(<Greeting firstName="Ada" subtitle="Here's how GCCC Ojodu is doing." />);

    expect(screen.getByRole('heading', { level: 1, name: 'Good morning, Ada' })).toHaveClass('font-bold', 'text-ink');
    expect(screen.getByText("Here's how GCCC Ojodu is doing.")).toHaveClass('text-ink-muted');
  });

  test('says good evening after six', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 1, 19, 0));
    render(<Greeting firstName="Samuel" subtitle="s" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Good evening, Samuel' })).toBeInTheDocument();
  });

  test('a long single-word name wraps instead of widening the page', () => {
    render(<Greeting firstName="Oluwatobilobaayomideoluwadamilare" subtitle="Hi." />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('wrap-break-word');
  });

  test('names the browser tab', () => {
    render(<Greeting firstName="Ada" subtitle="s" />);
    expect(document.title).toBe('Home | GCCC Ibadan');
  });
});
