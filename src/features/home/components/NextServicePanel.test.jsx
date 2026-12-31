import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aNextService, aSignedInPerson } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase F (spec 12): the next service on Home, for everyone signed in.
const openAsMember = () =>
  renderWithApp({ route: '/dashboard', session: aSession(), me: aSignedInPerson('member') });

describe('NextServicePanel', () => {
  test('shows the next service’s day and time', async () => {
    server.use(http.get(`${API}/me/next-service`, () => HttpResponse.json({ data: aNextService() })));
    openAsMember();

    const next = await screen.findByRole('region', { name: 'Next service' });
    expect(await within(next).findByText('Sunday service')).toBeInTheDocument();
    // 12-hour times (phase O).
    expect(next).toHaveTextContent('Sun 13 Dec, 9:00 am to 12:00 pm');
    expect(within(next).queryByRole('link', { name: /Join online/ })).not.toBeInTheDocument();
  });

  test('a service with no end time shows when it starts (phase O)', async () => {
    server.use(
      http.get(`${API}/me/next-service`, () =>
        HttpResponse.json({ data: aNextService({ name: 'Tuesday service', held_on: '2026-12-15', starts_at: '17:15', ends_at: null }) }),
      ),
    );
    openAsMember();

    const next = await screen.findByRole('region', { name: 'Next service' });
    expect(await within(next).findByText('Tuesday service')).toBeInTheDocument();
    expect(next).toHaveTextContent('Tue 15 Dec, 5:15 pm');
    expect(next).not.toHaveTextContent(' to ');
  });

  test('an online service has its link to join (phase O)', async () => {
    server.use(
      http.get(`${API}/me/next-service`, () =>
        HttpResponse.json({
          data: aNextService({
            name: 'Friday service',
            held_on: '2026-12-18',
            starts_at: '17:30',
            ends_at: null,
            mode: 'online',
            meeting_url: 'https://meet.example.org/gccc-friday',
          }),
        }),
      ),
    );
    openAsMember();

    const next = await screen.findByRole('region', { name: 'Next service' });
    // Named by what it shows (WCAG 2.5.3), and that it opens a new tab.
    const join = await within(next).findByRole('link', { name: 'Join online (opens in a new tab)' });
    expect(join).toHaveAttribute('href', 'https://meet.example.org/gccc-friday');
    expect(join).toHaveAttribute('target', '_blank');
    expect(join).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(join).toHaveTextContent('Join online');
    expect(next).toHaveTextContent('Online');
  });

  test('says when none is planned', async () => {
    openAsMember();

    const next = await screen.findByRole('region', { name: 'Next service' });
    expect(await within(next).findByText('No service is planned in the next two weeks.')).toBeInTheDocument();
  });

  test('while loading, it mirrors the panel', async () => {
    server.use(http.get(`${API}/me/next-service`, () => new Promise(() => {})));
    openAsMember();

    const next = await screen.findByRole('region', { name: 'Next service' });
    expect(next.querySelectorAll('[data-skeleton-service]')).toHaveLength(2);
  });
});
