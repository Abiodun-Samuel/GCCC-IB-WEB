import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { AccountStatusBadge } from './AccountStatusBadge';

describe('status badges', () => {
  test.each([
    ['pending', 'Waiting for approval'],
    ['invited', 'Invited'],
    ['active', 'Active'],
    ['deactivated', 'Deactivated'],
  ])('an account that is %s shows its words with an icon', (status, label) => {
    render(<AccountStatusBadge status={status} />);
    const badge = screen.getByText(label).closest('span');
    expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
