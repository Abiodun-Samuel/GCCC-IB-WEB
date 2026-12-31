import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { TOUCH_HEIGHT } from '../controlSize';
import { BackLink } from './BackLink';

describe('BackLink', () => {
  test('is a small link back to the list, named for screen readers', () => {
    render(
      <MemoryRouter>
        <BackLink to="/dashboard/first-timers?source=form" label="First timers" />
      </MemoryRouter>,
    );

    const back = screen.getByRole('link', { name: 'Back to First timers' });
    expect(back).toHaveAttribute('href', '/dashboard/first-timers?source=form');
    expect(back).toHaveTextContent('First timers');
    expect(back.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('on our navy it takes the navy’s own words’ colour, and a finger’s size on touch screens', () => {
    render(
      <MemoryRouter>
        <BackLink tone="feature" to="/sermons" label="Sermons" />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Back to Sermons' })).toHaveClass('text-on-feature-muted', TOUCH_HEIGHT);
  });
});
