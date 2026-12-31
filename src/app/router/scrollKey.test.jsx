import { screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { renderWithApp } from '@/test/render';

afterEach(() => vi.restoreAllMocks());

test('coming back to the homepage by a link starts at its top, not where it was left', async () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const { router } = renderWithApp({ route: '/' });
  await screen.findAllByRole('link', { name: /Sign In/ }, { timeout: 10_000 });

  // Scrolled down to the footer, then off to sign in, and home by the logo.
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(2400);
  await router.navigate('/sign-in');
  await screen.findByRole('heading', { name: 'Welcome back' }, { timeout: 10_000 });
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
  scrollTo.mockClear();
  await router.navigate('/');

  await waitFor(() => expect(scrollTo).toHaveBeenCalled(), { timeout: 5000 });
  expect(scrollTo).not.toHaveBeenCalledWith(0, 2400);
  expect(scrollTo).toHaveBeenCalledWith(0, 0);
});
