import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, test } from 'vitest';
import { PersonCell } from './PersonCell';

describe('PersonCell', () => {
  test('shows the avatar, the name as a link and the email under it', () => {
    const { container } = render(
      <MemoryRouter>
        <PersonCell name="Ada Obi" email="ada@example.com" to="/dashboard/members/1" />
      </MemoryRouter>,
    );
    expect(container.querySelector('[data-initials="AO"]')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Ada Obi' })).toHaveAttribute('href', '/dashboard/members/1');
    expect(screen.getByText('ada@example.com')).toHaveClass('text-caption');
  });

  test('without a link or email it is just the avatar and the name', () => {
    render(<PersonCell name="Tunde Lead" />);
    expect(screen.getByText('Tunde Lead')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('a note after the name stays out of the initials', () => {
    const { container } = render(<PersonCell name="Olu Owner" note="(you)" />);
    expect(screen.getByText('Olu Owner (you)')).toBeInTheDocument();
    expect(container.querySelector('[data-initials="OO"]')).not.toBeNull();
  });

  test('carries its state to the page it opens, say the list to go back to (phase O)', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '/dashboard/members',
          element: <PersonCell name="Ada Obi" to="/dashboard/members/1" state={{ from: '/dashboard/members?unit=U1' }} />,
        },
        { path: '/dashboard/members/:id', element: <p>Her page</p> },
      ],
      { initialEntries: ['/dashboard/members'] },
    );
    render(<RouterProvider router={router} />);

    await userEvent.click(screen.getByRole('link', { name: 'Ada Obi' }));

    expect(await screen.findByText('Her page')).toBeInTheDocument();
    expect(router.state.location.state).toEqual({ from: '/dashboard/members?unit=U1' });
  });
});
