import { screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';

afterEach(() => vi.restoreAllMocks());

test('moving to another page starts at its top, wherever the last one was scrolled to', async () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const { user } = renderWithApp({ route: '/', session: aSession(), me: aMe('worker') });
  // The homepage's chunks are large: the first wait allows for a busy, parallel run.
  const [account] = await screen.findAllByRole('button', { name: 'Account menu: Ada Obi' }, { timeout: 10_000 });
  await user.click(account);
  scrollTo.mockClear();

  await user.click(screen.getByRole('menuitem', { name: 'Dashboard' }));

  await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0), { timeout: 5000 });
});

test('going Back returns to where the last page was scrolled to', async () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const { router } = renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('worker') });
  await screen.findByRole('heading', { level: 1 }, { timeout: 10_000 });

  // Scrolled down the page, then off to another one and back.
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(640);
  await router.navigate('/dashboard/calls-and-visits');
  expect(router.state.location.pathname).toBe('/dashboard/calls-and-visits');
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
  scrollTo.mockClear();
  await router.navigate(-1);

  await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 640), { timeout: 5000 });
});
