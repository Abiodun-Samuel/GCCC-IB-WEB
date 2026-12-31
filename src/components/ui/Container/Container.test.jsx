import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Container } from './Container';

describe('Container', () => {
  test('is the dashboard’s one centred column: 80rem at most, with the page gutters (owner, 2026-12-03)', () => {
    render(<Container className="py-6">Page</Container>);

    expect(screen.getByText('Page')).toHaveClass('mx-auto', 'w-full', 'max-w-7xl', 'px-4', 'sm:px-6', 'lg:px-8', 'py-6');
  });
});
