import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  test('shows and hides the password', async () => {
    render(<PasswordInput aria-label="Password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  test('names what it holds when that isn’t a password', () => {
    render(<PasswordInput noun="key" aria-label="Key" />);
    expect(screen.getByRole('button', { name: 'Show key' })).toBeInTheDocument();
    expect(screen.getByLabelText('Key')).not.toHaveAttribute('noun');
  });
});
