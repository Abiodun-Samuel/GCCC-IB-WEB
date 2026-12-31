import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { FeatureGlow } from './FeatureGlow';

describe('FeatureGlow', () => {
  test('is decoration behind a dark banner’s content: hidden, unclickable, under it', () => {
    const { container } = render(
      <section className="relative isolate">
        <FeatureGlow />
      </section>,
    );

    const glows = container.querySelectorAll('[data-glow]');
    expect(glows).toHaveLength(2);
    for (const glow of glows) {
      expect(glow).toHaveAttribute('aria-hidden', 'true');
      expect(glow).toHaveClass('pointer-events-none', 'absolute', '-z-10');
    }
  });
});
