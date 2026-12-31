import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { RoleBadge } from './RoleBadge';

describe('RoleBadge', () => {
  test.each([
    ['admin', 'Admin'],
    ['worker', 'Member'],
    ['super_admin', 'Super admin'],
  ])('%s reads "%s"', (role, label) => {
    render(<RoleBadge role={role} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
