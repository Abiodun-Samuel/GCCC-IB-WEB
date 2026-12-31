import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/api/errors';
import { EmptyState } from '../EmptyState/EmptyState';
import { ErrorState } from './ErrorState';

describe('ErrorState', () => {
  test('says you are offline when the network is down', () => {
    render(<ErrorState error={new NetworkError('offline')} />);
    expect(screen.getByText('You’re offline. Check your connection and try again.')).toBeInTheDocument();
  });

  test('says you are offline when the device is offline, whatever the error', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(<ErrorState error={new Error('x')} />);
    expect(screen.getByText('You’re offline. Check your connection and try again.')).toBeInTheDocument();
  });

  test('shows the API message and its reference, and retries', async () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        error={new ApiError(500, { message: 'Server trouble.', code: 'server_error', request_id: 'REQ1' })}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText('Server trouble.')).toBeInTheDocument();
    expect(screen.getByText('Reference: REQ1')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  test('falls back to a plain message', () => {
    render(<ErrorState error={new Error('internal detail')} />);
    expect(screen.getByText('Something went wrong.')).toBeInTheDocument();
    expect(screen.queryByText('internal detail')).not.toBeInTheDocument();
  });

  test('an empty state is a centred card with a haloed icon', () => {
    const { container } = render(<EmptyState title="No teams yet" description="Add the first one." />);
    expect(container.firstChild).toHaveClass('items-center', 'text-center', 'bg-surface', 'border-line');
    expect(container.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
  });
});
