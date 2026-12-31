import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, test } from 'vitest';
import { Link } from './Link';

const renderIn = (ui) =>
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: ui }])} />);

describe('Link', () => {
  test('is a router link', () => {
    renderIn(<Link to="/forgot-password">Forgot your password?</Link>);
    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/forgot-password');
  });

  test('on our navy it takes the navy’s own words’ colour, underlined', () => {
    renderIn(<Link to="/x" variant="feature">Sunday services</Link>);
    const link = screen.getByRole('link', { name: 'Sunday services' });
    expect(link).toHaveClass('text-on-feature', 'underline');
    expect(link).not.toHaveClass('text-accent');
  });

  test('can look like a button', () => {
    renderIn(<Link to="/x" variant="button">Add an account</Link>);
    expect(screen.getByRole('link', { name: 'Add an account' })).toHaveClass('bg-action', 'text-on-action');
  });
});
