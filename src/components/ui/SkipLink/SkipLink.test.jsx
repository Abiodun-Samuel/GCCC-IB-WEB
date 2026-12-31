import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { SkipLink } from './SkipLink';

test('SkipLink jumps to the main content, shown only when focused', () => {
  render(<SkipLink />);

  const link = screen.getByRole('link', { name: 'Skip to main content' });
  expect(link).toHaveAttribute('href', '#main');
  expect(link).toHaveClass('-translate-y-[200%]', 'focus:translate-y-4');
});
