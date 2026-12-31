import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ToastProvider, useToast } from './Toast';

function Trigger() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.success('Saved')}>
      Save
    </button>
  );
}

describe('Toast', () => {
  afterEach(() => vi.useRealTimers());

  test('shows a message in a status region, then hides it after 5 seconds', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    act(() => screen.getByRole('button', { name: 'Save' }).click());
    expect(screen.getByRole('status')).toHaveTextContent('Saved');

    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('status')).not.toHaveTextContent('Saved');
  });

  test('a toast has a coloured edge for its tone and can be dismissed', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    act(() => screen.getByRole('button', { name: 'Save' }).click());
    const toast = screen.getByText('Saved').closest('[data-tone]');
    expect(toast).toHaveAttribute('data-tone', 'success');
    expect(toast).toHaveClass('border-l-4', 'border-l-success-solid', 'bg-surface-raised');
    // The alert's soft look: a tinted border and coloured text in small type.
    expect(toast).toHaveClass('border-success-line');
    expect(screen.getByText('Saved')).toHaveClass('text-ui', 'text-success-ink');
    expect(toast.querySelector('svg')).toHaveClass('size-4', 'text-success-solid');

    act(() => screen.getByRole('button', { name: 'Dismiss: Saved' }).click());
    expect(screen.getByRole('status')).not.toHaveTextContent('Saved');
  });
});
