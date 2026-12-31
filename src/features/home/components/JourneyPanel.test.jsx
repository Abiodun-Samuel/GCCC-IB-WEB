import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aJourney, aSignedInPerson, someFollowUpStatuses } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase F (spec 12; owner, 2026-12-10): a first timer's journey on Home, and
// who follows them up with Call and WhatsApp.
const openAsFirstTimer = () =>
  renderWithApp({ route: '/dashboard', session: aSession(), me: aSignedInPerson('first_timer') });
const serveJourney = (journey) =>
  server.use(http.get(`${API}/me/journey`, () => HttpResponse.json({ data: journey })));

describe('JourneyPanel', () => {
  // Thursday 10 December 2026 in Lagos, so the fixtures' dates read the same on any day the suite runs.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-10T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  test('names their stage in the church’s words (phase M)', async () => {
    server.use(http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ data: someFollowUpStatuses({ stages: { contact_made: { label: 'Reached' }, second_timer: { label: 'Returning guest' }, not_contacted: { label: 'Waiting for a call' } }, reasons: [{ key: 'moved_away', label: 'Relocated' }] }) })));
    serveJourney(aJourney());
    openAsFirstTimer();

    const journey = await screen.findByRole('region', { name: 'Your journey' }, { timeout: 10_000 });
    expect(await within(journey).findByText('Returning guest')).toBeInTheDocument();
  });

  test('shows the status, "2 of 5 visits" and the follow-up person with Call and WhatsApp', async () => {
    serveJourney(aJourney());
    openAsFirstTimer();

    const journey = await screen.findByRole('region', { name: 'Your journey' });
    expect(await within(journey).findByText('Second timer')).toBeInTheDocument();
    expect(within(journey).getByRole('progressbar', { name: '2 of 5 visits' })).toHaveAttribute(
      'aria-valuenow',
      '2',
    );
    expect(journey).toHaveTextContent('Someone will visit you by Sun 20 Dec.');
    expect(within(journey).getByText('Wale Bello')).toBeInTheDocument();
    expect(within(journey).getByRole('link', { name: 'Call Wale' })).toHaveAttribute(
      'href',
      'tel:+2348031112222',
    );
    expect(within(journey).getByRole('link', { name: 'WhatsApp Wale' })).toHaveAttribute(
      'href',
      'https://wa.me/2348039998888',
    );
  });

  test('never promises a visit by a day already gone (final review)', async () => {
    serveJourney(aJourney({ visit_due_on: '2026-12-04' }));
    openAsFirstTimer();

    const journey = await screen.findByRole('region', { name: 'Your journey' });
    expect(await within(journey).findByText('Someone will visit you soon.')).toBeInTheDocument();
    expect(journey).not.toHaveTextContent('by Fri 4 Dec');
  });

  test('says when the two-week visit has happened', async () => {
    serveJourney(aJourney({ visited: true }));
    openAsFirstTimer();

    const journey = await screen.findByRole('region', { name: 'Your journey' });
    expect(await within(journey).findByText('You’ve had your two-week visit.')).toBeInTheDocument();
  });

  test('says someone will be in touch when nobody follows them up', async () => {
    serveJourney(aJourney({ follow_up: null }));
    openAsFirstTimer();

    const journey = await screen.findByRole('region', { name: 'Your journey' });
    expect(
      await within(journey).findByText('Someone from the church will be in touch soon.'),
    ).toBeInTheDocument();
    expect(within(journey).queryByRole('link', { name: /Call/ })).not.toBeInTheDocument();
  });

  test('while loading, it mirrors the panel: the status, the visits and the follow-up person', async () => {
    server.use(http.get(`${API}/me/journey`, () => new Promise(() => {})));
    openAsFirstTimer();

    const journey = await screen.findByRole('region', { name: 'Your journey' });
    expect(journey.querySelectorAll('[data-skeleton-journey]')).toHaveLength(3);
  });
});
