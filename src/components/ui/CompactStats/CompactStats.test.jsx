import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { CompactStats, CompactStatsSkeleton } from './CompactStats';

describe('CompactStats', () => {
  test('lists each number under its label, in a list named for them', () => {
    render(
      <CompactStats
        label="The last 7 days"
        stats={[
          { label: 'Sent', value: '12' },
          { label: 'Failed', value: '2', warn: true },
        ]}
      />,
    );

    const list = screen.getByRole('list', { name: 'The last 7 days' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Sent12', 'Failed2']);
    expect(within(list).getByText('2')).toHaveClass('text-warning-ink');
    expect(within(list).getByText('12')).toHaveClass('text-ink');
  });

  test('its placeholder has a tile per number, in the same grid', () => {
    const { container } = render(<CompactStatsSkeleton count={3} className="sm:grid-cols-3" />);

    const tiles = container.querySelectorAll('[data-skeleton-compact-stat]');
    expect(tiles).toHaveLength(3);
    expect(tiles[0].parentElement).toHaveClass('grid', 'sm:grid-cols-3');
  });
});
