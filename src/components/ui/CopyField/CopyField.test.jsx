import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ToastProvider } from '../Toast/Toast';
import { CopyField } from './CopyField';

const show = () =>
  render(
    <ToastProvider>
      <CopyField label="Key" value="abc123" hint="It goes in ZeptoMail." />
    </ToastProvider>,
  );

describe('CopyField', () => {
  test('copies its value and says so', async () => {
    const user = userEvent.setup();
    show();
    const field = screen.getByRole('textbox', { name: 'Key' });
    expect(field).toHaveValue('abc123');
    expect(field).toHaveAttribute('readonly');
    expect(field).toHaveAccessibleDescription('It goes in ZeptoMail.');

    await user.click(screen.getByRole('button', { name: 'Copy Key' }));
    expect(await screen.findByText('Key copied')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe('abc123');
  });

  test('without a clipboard, chooses the words to copy by hand', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'));
    show();

    await user.click(screen.getByRole('button', { name: 'Copy Key' }));
    expect(await screen.findByText('Couldn’t copy it. It’s selected: copy it yourself.')).toBeInTheDocument();
    const field = screen.getByRole('textbox', { name: 'Key' });
    expect(field).toHaveFocus();
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 6]);
  });
});
