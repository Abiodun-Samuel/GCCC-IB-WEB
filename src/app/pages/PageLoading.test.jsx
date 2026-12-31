import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { createQueryClient } from '@/app/providers';
import { aChurchProfile } from '@/test/fixtures';
import { API, server } from '@/test/server';
import { PageLoading } from './PageLoading';

const renderScreen = () =>
  render(
    <QueryClientProvider client={createQueryClient({ retry: false })}>
      <PageLoading />
    </QueryClientProvider>,
  );
const withProfile = (answer) => server.use(http.get(`${API}/church/profile`, answer));

describe('PageLoading', () => {
  test('shows the church’s mark and a moving bar, with no visible "Loading…" text', () => {
    renderScreen();

    expect(screen.getByRole('img', { name: 'GCCC Ibadan logo' })).toBeInTheDocument();
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    expect(screen.getByTestId('loading-bar')).toBeInTheDocument();
  });

  test('until the church’s details load, a block stands in for its logo; then its own: never the default first', async () => {
    let answer;
    withProfile(async () => {
      await new Promise((resolve) => {
        answer = resolve;
      });
      return HttpResponse.json({ data: aChurchProfile({ logo_url: 'https://res.cloudinary.com/demo/splash.png' }) });
    });
    renderScreen();

    expect(document.querySelector('[data-logo-skeleton]')).not.toBeNull();
    expect(document.querySelector('img')).toBeNull();
    await waitFor(() => expect(answer).toBeDefined());
    answer();
    await waitFor(() => expect(document.querySelector('img')).toHaveAttribute('src', 'https://res.cloudinary.com/demo/splash.png'));
  });

  test('a church with no logo has the GCCC mark', async () => {
    withProfile(() => HttpResponse.json({ data: aChurchProfile({ logo_url: null }) }));
    renderScreen();

    await waitFor(() => expect(document.querySelector('img')).toHaveAttribute('src', '/images/logo/gccc.png'));
  });

  test('tells screen readers it is loading', () => {
    renderScreen();

    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(screen.getByText('Loading')).toHaveClass('sr-only');
  });

  test('fades in after a short delay, so a quick load never flashes it', () => {
    renderScreen();

    expect(screen.getByRole('status').closest('.animate-reveal')).not.toBeNull();
  });

  test('has Nurvimo’s pulsing glow behind the mark and a gradient bar', () => {
    const { container } = renderScreen();
    expect(container.querySelector('.animate-brand-pulse')).not.toBeNull();
    expect(screen.getByTestId('loading-bar')).toHaveClass(
      'bg-linear-to-r',
      'from-primary-500',
      'to-primary-400',
    );
  });
});
