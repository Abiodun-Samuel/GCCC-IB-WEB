import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

const renderDialog = (props = {}) => {
  const onOpenChange = vi.fn();
  render(
    <ConfirmDialog
      isOpen
      onOpenChange={onOpenChange}
      title="Deactivate Ada?"
      message="They'll be signed out."
      confirmLabel="Deactivate"
      tone="danger"
      onConfirm={vi.fn()}
      {...props}
    />,
  );
  return onOpenChange;
};

describe('ConfirmDialog', () => {
  test('is a named dialog that takes focus', async () => {
    renderDialog();
    const dialog = await screen.findByRole('alertdialog', { name: 'Deactivate Ada?' });
    expect(dialog).toHaveTextContent("They'll be signed out.");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  });

  test('names its way out when "Cancel" would read as the action', async () => {
    const user = userEvent.setup();
    const onOpenChange = renderDialog({ title: 'Cancel this message?', confirmLabel: 'Cancel message', cancelLabel: 'Keep it' });

    await user.click(await screen.findByRole('button', { name: 'Keep it' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });

  test('Escape closes it', async () => {
    const onOpenChange = renderDialog();
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('confirming shows loading until it finishes, then closes', async () => {
    let finish;
    const onConfirm = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    const onOpenChange = renderDialog({ onConfirm });

    await userEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    expect(screen.getByRole('button', { name: 'Deactivate' })).toHaveAttribute('aria-busy', 'true');
    expect(onOpenChange).not.toHaveBeenCalledWith(false);

    finish();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});

describe('ConfirmDialog with a typed confirmation', () => {
  test('keeps the action disabled until the exact text is typed', async () => {
    const onConfirm = vi.fn();
    renderDialog({ title: 'Delete GCCC Ojodu?', confirmLabel: 'Delete church', confirmationText: 'GCCC Ojodu', onConfirm });

    const confirm = screen.getByRole('button', { name: 'Delete church' });
    expect(confirm).toBeDisabled();

    const input = screen.getByLabelText('Type GCCC Ojodu to confirm');
    await userEvent.type(input, 'GCCC Ojod');
    expect(confirm).toBeDisabled();
    await userEvent.type(input, 'u');
    expect(confirm).toBeEnabled();

    await userEvent.click(confirm);
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
  });

  test('ignores capitals, accents and the apostrophe’s style (round 3A)', async () => {
    renderDialog({ title: 'Delete Adéwálé O’Neil?', confirmLabel: 'Delete permanently', confirmationText: 'Adéwálé O’Neil' });

    const confirm = screen.getByRole('button', { name: 'Delete permanently' });
    await userEvent.type(screen.getByLabelText('Type Adéwálé O’Neil to confirm'), "adewale o'neil");
    expect(confirm).toBeEnabled();
  });
});
