import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { SegmentBar } from './SegmentBar';

describe('SegmentBar', () => {
  test('draws one segment per step, the first ones filled, hidden from assistive technology', () => {
    const { container } = render(<SegmentBar total={7} filled={3} />);

    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('[data-segment]')).toHaveLength(7);
    const filled = container.querySelectorAll('[data-filled]');
    expect(filled).toHaveLength(3);
    expect([...container.querySelectorAll('[data-segment]')].slice(0, 3)).toEqual([...filled]);
  });

  test.each([
    ['primary', 'bg-action'],
    ['success', 'bg-success-solid'],
    ['neutral', 'bg-ink-subtle'],
  ])('the %s tone fills with its own token, and the rest are the line colour', (tone, fill) => {
    const { container } = render(<SegmentBar total={5} filled={2} tone={tone} />);

    for (const segment of container.querySelectorAll('[data-filled]')) expect(segment).toHaveClass(fill);
    for (const segment of container.querySelectorAll('[data-segment]:not([data-filled])')) {
      expect(segment).toHaveClass('bg-line-strong');
    }
  });

  test('never fills more segments than it has, nor fewer than none', () => {
    const { container, rerender } = render(<SegmentBar total={5} filled={9} />);
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(5);

    rerender(<SegmentBar total={5} filled={-1} />);
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(0);
  });
});
