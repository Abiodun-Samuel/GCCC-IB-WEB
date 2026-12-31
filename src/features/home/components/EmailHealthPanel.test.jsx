import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anEmailHealth } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase F (spec 12; owner, 2026-12-10): email health on the super admin's Home.
const openAs = (role) => renderWithApp({ route: '/dashboard', session: aSession(), me: aMe(role) });

describe('EmailHealthPanel', () => {
  test('shows the week’s counts and the latest failures linking to their messages', async () => {
    server.use(
      http.get(`${API}/email-health`, () =>
        HttpResponse.json({
          data: anEmailHealth({
            people: { sent: 120, skipped: 4, failed: 2 },
            app_failed: 1,
            bounced: 3,
            spam: 1,
            failures: [
              {
                message_id: 'M1',
                subject: 'See you on Sunday',
                person_name: 'Ada Okafor',
                failed_at: '2026-12-09T15:00:00Z',
              },
              {
                message_id: 'M2',
                subject: 'Welcome to GCCC Ibadan',
                person_name: null,
                failed_at: '2026-12-08T10:00:00Z',
              },
            ],
          }),
        }),
      ),
    );
    openAs('super_admin');

    const health = await screen.findByRole('region', { name: 'Email health' });
    const counts = await within(health).findByRole('list', { name: 'The last 7 days' });
    expect(counts).toHaveTextContent('Sent120');
    expect(counts).toHaveTextContent('Skipped4');
    expect(counts).toHaveTextContent('Failed2');
    expect(counts).toHaveTextContent('Sign-in and notice emails that failed1');
    // From ZeptoMail's webhook (phase Q).
    expect(counts).toHaveTextContent('Addresses that bounced3');
    expect(counts).toHaveTextContent('Marked as spam1');
    const failures = within(health).getByRole('list', { name: 'Latest failures' });
    const [first, second] = within(failures).getAllByRole('listitem');
    expect(within(first).getByRole('link', { name: 'See you on Sunday' })).toHaveAttribute(
      'href',
      '/dashboard/messages/M1',
    );
    expect(first).toHaveTextContent('Ada Okafor');
    expect(second).toHaveTextContent('Deleted person');
  });

  test('while loading, it mirrors the panel: the six counts and what failed (final review)', async () => {
    server.use(http.get(`${API}/email-health`, () => new Promise(() => {})));
    openAs('super_admin');

    const health = await screen.findByRole('region', { name: 'Email health' });
    expect(health.querySelectorAll('[data-skeleton-compact-stat]')).toHaveLength(6);
    expect(health.querySelectorAll('[data-skeleton-failures]')).toHaveLength(1);
  });

  test('says when nothing failed', async () => {
    openAs('super_admin');

    const health = await screen.findByRole('region', { name: 'Email health' });
    expect(await within(health).findByText('Nothing failed this week.')).toBeInTheDocument();
  });

  test('isn’t on an admin’s Home', async () => {
    let asked = false;
    server.use(
      http.get(`${API}/email-health`, () => {
        asked = true;
        return HttpResponse.json({ data: anEmailHealth() });
      }),
    );
    openAs('admin');

    await screen.findByRole('region', { name: 'Run the church' });
    expect(screen.queryByRole('region', { name: 'Email health' })).not.toBeInTheDocument();
    expect(asked).toBe(false);
  });
});
