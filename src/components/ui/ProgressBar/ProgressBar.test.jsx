import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  test('is a progress bar named by its label, with its value and its end, and shows the label', () => {
    render(<ProgressBar label="Step 2 of 4" value={2} max={4} />);

    const bar = screen.getByRole('progressbar', { name: 'Step 2 of 4' });
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuemax', '4');
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
    expect(bar.querySelector('[data-fill]')).toHaveStyle({ width: '50%' });
  });
});
