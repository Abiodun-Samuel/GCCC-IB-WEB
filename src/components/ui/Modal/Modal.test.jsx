import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Modal } from './Modal';

describe('Modal', () => {
  test('is a dialog named by its title', async () => {
    render(
      <Modal title="Add an account" isOpen onOpenChange={() => {}}>
        <p>Form here</p>
      </Modal>,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Add an account' });
    expect(dialog).toHaveTextContent('Form here');
  });

  test('renders nothing when closed', () => {
    render(
      <Modal title="Add an account" isOpen={false} onOpenChange={() => {}}>
        <p>Form here</p>
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('sits on a blurred backdrop, in a raised panel with a header strip and a close button', async () => {
    render(
      <Modal title="Add an account" isOpen onOpenChange={() => {}}>
        <p>Form here</p>
      </Modal>,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Add an account' });
    expect(dialog.closest('.bg-surface-raised')).not.toBeNull();
    expect(document.querySelector('.bg-overlay')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  test('fills a phone’s screen, and a bigger one but for the backdrop’s edge, when asked to be full size (phase R)', async () => {
    render(
      <Modal title="Ada’s photo" size="full" isOpen onOpenChange={() => {}}>
        <p>Photo here</p>
      </Modal>,
    );
    const panel = (await screen.findByRole('dialog', { name: 'Ada’s photo' })).closest('.bg-surface-raised');
    expect(panel).toHaveClass('h-dvh', 'sm:h-[calc(100dvh-2rem)]', 'sm:max-w-5xl');
    expect(panel).not.toHaveClass('sm:max-w-lg');
  });

  test('keeps its usual size by default', async () => {
    render(
      <Modal title="Add an account" isOpen onOpenChange={() => {}}>
        <p>Form here</p>
      </Modal>,
    );
    const panel = (await screen.findByRole('dialog', { name: 'Add an account' })).closest(
      '.bg-surface-raised',
    );
    expect(panel).toHaveClass('sm:max-w-lg', 'max-h-[92dvh]');
  });
});
