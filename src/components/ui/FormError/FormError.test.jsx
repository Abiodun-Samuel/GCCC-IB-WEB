import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/api/errors';
import { FormError } from './FormError';

describe('FormError', () => {
  test('shows nothing without an error', () => {
    const { container } = render(<FormError error={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('announces the message as an alert', () => {
    render(
      <FormError
        error={
          new ApiError(403, {
            message: 'Your account is deactivated.',
            code: 'account_deactivated',
            request_id: 'R1',
          })
        }
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Your account is deactivated.');
    expect(screen.queryByText(/Reference/)).not.toBeInTheDocument();
  });

  test('a server error shows its reference for support', () => {
    render(
      <FormError
        error={new ApiError(500, { message: 'Server error.', code: 'server_error', request_id: 'REQ9' })}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Server error.');
    expect(screen.getByRole('alert')).toHaveTextContent('Reference: REQ9');
  });

  test('a network error shows its own message', () => {
    render(<FormError error={new NetworkError('failed')} />);
    expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t reach the server. Try again.');
  });

  test('scrolls itself into view when it appears, so a phone shows it above the form', () => {
    const scrollIntoView = vi.fn();
    const original = window.HTMLElement.prototype.scrollIntoView;
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    try {
      const { rerender } = render(<FormError error={null} />);
      expect(scrollIntoView).not.toHaveBeenCalled();

      rerender(<FormError error={new ApiError(403, { message: 'Not allowed.', code: 'forbidden' })} />);
      expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'nearest' }));
    } finally {
      window.HTMLElement.prototype.scrollIntoView = original;
    }
  });
});
