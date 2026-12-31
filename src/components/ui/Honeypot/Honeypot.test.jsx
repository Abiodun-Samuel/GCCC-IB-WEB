import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Honeypot } from './Honeypot';

test('nobody sees it, hears it or tabs to it, and no browser fills it in', () => {
  const { container } = render(<Honeypot registration={{ name: 'website' }} />);

  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  const field = container.querySelector('input[name="website"]');
  expect(field).toHaveAttribute('tabindex', '-1');
  expect(field).toHaveAttribute('autocomplete', 'off');
  expect(container.firstChild).toHaveClass('sr-only');
});
