import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { StatBand, StatBandSkeleton } from './StatBand';

describe('StatBand', () => {
  test('is a description list in Nurvimo’s grid, with a caption under it', () => {
    const { container } = render(
      <StatBand caption="As of 5 minutes ago">
        <div>tile</div>
      </StatBand>,
    );
    expect(container.querySelector('dl')).toHaveClass('grid', 'sm:grid-cols-2', 'xl:grid-cols-4');
    expect(screen.getByText('As of 5 minutes ago')).toHaveClass('text-ink-muted');
  });

  test('its skeleton has four tiles by default and is hidden from assistive technology', () => {
    const { container } = render(<StatBandSkeleton />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('[data-testid="stat-tile-skeleton"]')).toHaveLength(4);
  });
});
