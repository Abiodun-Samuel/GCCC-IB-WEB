import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, test } from 'vitest';
import { useNewParam } from './useNewParam';

function Page({ enabled }) {
  const [open, close] = useNewParam(enabled);
  return open ? (
    <button type="button" onClick={close}>
      Close the dialog
    </button>
  ) : (
    <p>No dialog</p>
  );
}

const mount = (url, enabled) => {
  const router = createMemoryRouter([{ path: '/dashboard/members', element: <Page enabled={enabled} /> }], {
    initialEntries: [url],
  });
  render(<RouterProvider router={router} />);
  return router;
};

describe('useNewParam', () => {
  test('opens when ?new=1 and the viewer may use it', () => {
    mount('/dashboard/members?new=1', true);
    expect(screen.getByRole('button', { name: 'Close the dialog' })).toBeInTheDocument();
  });

  test('opens only when enabled: someone who can’t add gets no dialog', () => {
    mount('/dashboard/members?new=1', false);
    expect(screen.getByText('No dialog')).toBeInTheDocument();
  });

  test('stays shut without ?new=1', () => {
    mount('/dashboard/members?page=2', true);
    expect(screen.getByText('No dialog')).toBeInTheDocument();
  });

  test('closing removes the parameter (in place), so going back or reloading doesn’t reopen it', () => {
    const router = mount('/dashboard/members?new=1&page=2', true);
    act(() => screen.getByRole('button', { name: 'Close the dialog' }).click());

    expect(screen.getByText('No dialog')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?page=2');
    expect(router.state.historyAction).toBe('REPLACE');
  });
});
