import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { RelativeTime } from './RelativeTime';

afterEach(() => vi.useRealTimers());

describe('RelativeTime', () => {
  test('reads as a relative time, with the full date in the church’s time zone on hover', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-01T13:05:00Z'), toFake: ['Date'] });
    render(<RelativeTime iso="2026-11-28T13:05:00Z" timeZone="Africa/Lagos" />);
    const time = await screen.findByText('3 days ago');
    expect(time).toHaveAttribute('title', '28 Nov 2026, 2:05 pm');
    expect(time).toHaveAttribute('datetime', '2026-11-28T13:05:00Z');
  });

  test('shows nothing when there is no date', () => {
    const { container } = render(<RelativeTime iso={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
