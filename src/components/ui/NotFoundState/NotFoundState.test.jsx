import { render, screen } from '@testing-library/react';
import { UsersRound } from 'lucide-react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, test } from 'vitest';
import { NotFoundState } from './NotFoundState';

const renderIt = (props) =>
  render(<RouterProvider router={createMemoryRouter([{ path: '*', element: <NotFoundState {...props} /> }])} />);

describe('NotFoundState (2F item 1)', () => {
  test('says what wasn’t found, why, and the way back, centred under an icon badge', () => {
    renderIt({
      icon: UsersRound,
      title: 'Unit not found',
      description: 'It may have been deleted, or the link is wrong.',
      action: { to: '/dashboard/units', label: 'Back to units' },
    });

    const heading = screen.getByRole('heading', { level: 1, name: 'Unit not found' });
    const block = heading.closest('[data-not-found]');
    expect(block).toHaveClass('mx-auto', 'text-center', 'items-center');
    expect(screen.getByText('It may have been deleted, or the link is wrong.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to units' })).toHaveAttribute('href', '/dashboard/units');
    expect(block.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
