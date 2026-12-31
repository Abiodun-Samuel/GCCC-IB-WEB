import { render, screen } from '@testing-library/react';
import { Users } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { StatBand } from '../StatBand/StatBand';
import { StatTile } from './StatTile';

const inBand = (tile) =>
  render(
    <MemoryRouter>
      <StatBand caption="As of just now">{tile}</StatBand>
    </MemoryRouter>,
  );

describe('StatTile', () => {
  test('names the number with its label, which links the whole card to its page', () => {
    inBand(<StatTile icon={Users} label="Staff" value={12} hint="Staff who can sign in" foot="2 invitations waiting" to="/dashboard/members?account=active" />);

    expect(screen.getByRole('link', { name: 'Staff' })).toHaveAttribute('href', '/dashboard/members?account=active');
    expect(screen.getByRole('term')).toHaveTextContent('Staff');
    expect(screen.getByRole('definition')).toHaveTextContent('12');
    expect(screen.getByText('Staff who can sign in')).toBeInTheDocument();
    expect(screen.getByText('2 invitations waiting')).toBeInTheDocument();
  });

  test('formats a big number and lets it wrap rather than overflow', () => {
    inBand(<StatTile icon={Users} label="Staff" value={12345} hint="In every unit" />);

    const value = screen.getByText('12,345');
    expect(value).toHaveClass('tabular-nums', 'break-words');
  });

  test('without a page to open, there is no link', () => {
    inBand(<StatTile icon={Users} label="Staff" value={3} hint="In every unit" />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('a warning footer is coloured, and its words carry the meaning', () => {
    inBand(<StatTile icon={Users} label="Teams" value={4} hint="h" foot="1 worker without a team" footTone="warning" />);
    expect(screen.getByText('1 worker without a team')).toHaveClass('text-warning-ink');
  });

  test('the label is Nurvimo’s small uppercase label', () => {
    inBand(<StatTile icon={Users} label="Staff" value={3} hint="h" />);
    expect(screen.getByText('Staff')).toHaveClass('uppercase', 'tracking-[0.14em]', 'text-ink-subtle');
  });
});
