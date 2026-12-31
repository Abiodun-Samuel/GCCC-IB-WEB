import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aChecklist, aFollowUpLeader, aMessage, paginated, someFollowUpStatuses } from '@/test/fixtures';
import { pageColumnOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const SENT = aMessage({
  id: 'M1',
  subject: 'Welcome, {first_name}',
  body_html: '<p>Hello <strong>{first_name}</strong></p>',
  counts: { total: 3, pending: 0, sent: 1, skipped: 1, failed: 1 },
  recipients: [
    { person: { id: 'P1', name: 'Ada Okafor', membership: 'first_timer' }, status: 'sent', skip_reason: null, sent_at: '2026-12-03T09:00:00Z' },
    { person: { id: 'P2', name: 'Bola Ade', membership: 'member' }, status: 'skipped', skip_reason: 'emails_stopped', sent_at: null },
    { person: null, status: 'failed', skip_reason: null, sent_at: null },
  ],
});

/** A banner's facts, term to value. */
const factsOf = (region) =>
  Object.fromEntries([...region.querySelectorAll('dt')].map((term) => [term.textContent, term.nextElementSibling.textContent]));

const open = (message) => {
  server.use(http.get(`${API}/messages/${message.id}`, () => HttpResponse.json({ data: message })));
  return renderWithApp({ route: `/dashboard/messages/${message.id}`, session: aSession(), me: aFollowUpLeader() });
};

describe('an email to a group (phase Q, ADR 0049)', () => {
  const GROUP = aMessage({
    id: 'M8',
    subject: 'Sunday',
    audience: { kind: 'everyone', unit: null },
    counts: { total: 312, pending: 0, to_send: 0, sent: 290, skipped: 21, failed: 1 },
  });

  test('says which group, and lists its people a page at a time, or only those who didn’t get it', async () => {
    const asked = [];
    server.use(
      http.get(`${API}/messages/M8/recipients`, ({ request }) => {
        const query = new URL(request.url).searchParams;
        asked.push(query.get('filter[got]'));
        return HttpResponse.json(
          query.get('filter[got]') === 'no'
            ? paginated([{ id: 'C2', person: { id: 'P2', name: 'Bola Ade', membership: 'member' }, status: 'skipped', skip_reason: 'account_off', sent_at: null }])
            : paginated([{ id: 'C1', person: { id: 'P1', name: 'Ada Okafor', membership: 'first_timer' }, status: 'sent', skip_reason: null, sent_at: '2026-12-03T09:00:00Z' }], { total: 312, last_page: 16 }),
        );
      }),
    );
    const { user } = open(GROUP);

    expect(await screen.findByRole('link', { name: 'Ada Okafor' })).toBeInTheDocument();
    expect(factsOf(screen.getByRole('region', { name: 'Sunday' })).To).toBe('Everyone, 312 people');
    expect(screen.getByRole('region', { name: 'Delivery' })).toHaveTextContent('290 sent, 21 skipped, 1 failed');
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Didn’t get it/ }));
    expect(await screen.findByRole('link', { name: 'Bola Ade' })).toBeInTheDocument();
    expect(screen.getByText('Account deactivated')).toBeInTheDocument();
    expect(asked).toEqual([null, 'no']);
  });

  test('counts a bounce among those who didn’t get it (phase Q)', async () => {
    server.use(http.get(`${API}/messages/M8/recipients`, () => HttpResponse.json(paginated([]))));
    open({ ...GROUP, tracking: { opened: 100, clicked: 12, bounced: 3, spam: 0 } });

    expect(await screen.findByRole('tab', { name: /Didn’t get it/ })).toHaveTextContent('25');
  });

  test('a unit that’s gone is still “A unit”', async () => {
    server.use(http.get(`${API}/messages/M8/recipients`, () => HttpResponse.json(paginated([]))));
    open({ ...GROUP, audience: { kind: 'unit', unit: null } });

    expect(await screen.findByText(/A unit, 312 people/)).toBeInTheDocument();
  });
});

describe('what became of each email (phase Q, ADR 0052)', () => {
  const TRACKED = aMessage({
    id: 'M9',
    subject: 'Sunday',
    counts: { total: 5, pending: 0, to_send: 0, sent: 4, skipped: 1, failed: 0 },
    tracking: { opened: 3, clicked: 1, bounced: 1, spam: 1 },
    recipients: [
      { id: 'C1', person: { id: 'P1', name: 'Ada Okafor', membership: 'first_timer' }, status: 'sent', skip_reason: null, sent_at: '2026-12-03T09:00:00Z', email_state: 'opened' },
      { id: 'C2', person: { id: 'P2', name: 'Bola Ade', membership: 'member' }, status: 'sent', skip_reason: null, sent_at: '2026-12-03T09:00:00Z', email_state: 'clicked' },
      { id: 'C3', person: { id: 'P3', name: 'Chidi Eze', membership: 'member' }, status: 'sent', skip_reason: null, sent_at: '2026-12-03T09:00:00Z', email_state: 'bounced' },
      { id: 'C4', person: { id: 'P4', name: 'Dayo Ola', membership: 'member' }, status: 'sent', skip_reason: null, sent_at: '2026-12-03T09:00:00Z', email_state: 'spam' },
      { id: 'C5', person: { id: 'P5', name: 'Efe Uche', membership: 'member' }, status: 'skipped', skip_reason: 'bad_address', sent_at: null, email_state: null },
    ],
  });

  test('says how many were opened, clicked, bounced or marked as spam, and each person’s own state', async () => {
    open(TRACKED);

    const delivery = await screen.findByRole('region', { name: 'Delivery' });
    expect(within(delivery).getByText('3 opened, 1 clicked a link, 1 bounced, 1 marked it as spam')).toBeInTheDocument();
    const rows = within(screen.getByRole('table', { name: 'Who it went to' })).getAllByRole('row');
    const row = (name) => rows.find((each) => within(each).queryByRole('link', { name }));
    expect(row('Ada Okafor')).toHaveTextContent('Opened');
    expect(row('Bola Ade')).toHaveTextContent('Clicked a link');
    expect(row('Chidi Eze')).toHaveTextContent('Bounced');
    expect(row('Chidi Eze')).toHaveTextContent('The address bounced for good');
    expect(row('Dayo Ola')).toHaveTextContent('Marked as spam');
    expect(row('Dayo Ola')).toHaveTextContent('Their emails have stopped');
    expect(row('Efe Uche')).toHaveTextContent('Skipped');
    expect(row('Efe Uche')).toHaveTextContent('The address bounced before');
  });

  test('says nothing more while nothing is known', async () => {
    open({ ...TRACKED, tracking: { opened: 0, clicked: 0, bounced: 0, spam: 0 } });

    expect(await screen.findByRole('link', { name: 'Ada Okafor' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Delivery' })).toHaveTextContent(/^4 sent, 1 skipped$/);
  });
});

describe('the message’s banner and delivery strip (design A)', () => {
  const SCHEDULED = aMessage({ id: 'M2', status: 'scheduled', send_at: '2026-12-06T07:00:00Z', sent_at: null, counts: { total: 3, pending: 3, to_send: 0, sent: 0, skipped: 0, failed: 0 }, recipients: [], can: { cancel: true, tick: false } });

  test('the message’s banner: its title, status, Cancel and four facts', async () => {
    open(SCHEDULED);

    const banner = await screen.findByRole('region', { name: 'Welcome, {first_name}' });
    expect(banner.querySelector('[data-banner-labels]')).toHaveTextContent('Scheduled');
    expect(factsOf(banner)).toEqual({ How: 'By email', Sends: '6 Dec 2026, 8:00 am', From: 'Ada Obi', To: '3 people' });
    expect(within(banner).getByRole('button', { name: 'Cancel message' })).toBeInTheDocument();
    // The facts are in the banner: no Summary card.
    expect(screen.queryByText('Summary')).not.toBeInTheDocument();
  });

  test('sent with a failure: the delivery strip is amber and says how it went', async () => {
    open(SENT);

    const delivery = await screen.findByRole('region', { name: 'Delivery' });
    expect(delivery).toHaveClass('border-l-warning-solid');
    expect(delivery).toHaveTextContent('1 sent, 1 skipped, 1 failed');
    expect(factsOf(screen.getByRole('region', { name: 'Welcome, {first_name}' })).Sent).toBe('3 Dec 2026, 10:00 am');
  });

  test('sent to everyone is green; scheduled is blue and not sent yet; cancelled is grey', async () => {
    for (const [message, edge, words] of [
      [aMessage({ id: 'M4' }), 'border-l-success-solid', '1 sent'],
      [SCHEDULED, 'border-l-info-solid', 'Not sent yet'],
      [aMessage({ id: 'M5', status: 'cancelled', counts: { total: 3, pending: 0, to_send: 0, sent: 0, skipped: 0, failed: 0 } }), 'border-l-line-strong', 'Not sent'],
    ]) {
      const { unmount } = open(message);
      const delivery = await screen.findByRole('region', { name: 'Delivery' });
      expect(delivery).toHaveClass(edge);
      expect(delivery).toHaveTextContent(new RegExp(`^${words}$`));
      unmount();
    }
  });

  test('the banner, the strip, the message and the copies are spaced apart, as on a person’s page', async () => {
    open(SCHEDULED);

    const banner = await screen.findByRole('region', { name: 'Welcome, {first_name}' });
    expect(pageColumnOf(banner)).toHaveClass('flex', 'flex-col', 'gap-6');
    expect(pageColumnOf(banner)).toContainElement(screen.getByRole('region', { name: 'Delivery' }));
  });

  test('by hand, the banner says Made and the checklist follows', async () => {
    open(aChecklist());

    const banner = await screen.findByRole('region', { name: 'WhatsApp message' });
    expect(banner.querySelector('[data-banner-labels]')).toHaveTextContent('To send');
    expect(factsOf(banner)).toMatchObject({ How: 'By WhatsApp, sent by hand', Made: '3 Dec 2026, 10:00 am' });
    expect(screen.getByRole('region', { name: 'Delivery' })).toHaveClass('border-l-info-solid');
    expect(banner.compareDocumentPosition(screen.getByRole('table', { name: 'Who to send it to' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('the message is a card with its heading by its icon', async () => {
    open(SENT);

    // The loading banner is called Message too: wait for the page.
    await screen.findByRole('region', { name: 'Delivery' });
    const card = screen.getByRole('region', { name: 'Message' });
    expect(within(card).getByRole('heading', { level: 2, name: 'Message' })).toBeInTheDocument();
    expect(card.querySelector('.bg-primary-100')).not.toBeNull();
  });
});

describe('MessageDetailPage', () => {
  test('shows what was sent and how each person’s copy went', async () => {
    open(SENT);

    expect(await screen.findByRole('heading', { name: 'Welcome, {first_name}' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Messages' })).toHaveAttribute('href', '/dashboard/messages');
    expect(screen.getByRole('region', { name: 'Message' })).toHaveTextContent('Hello {first_name}');

    const copies = screen.getByRole('table', { name: 'Who it went to' });
    // Each person's page under their list (phase O).
    expect(within(copies).getByRole('link', { name: 'Ada Okafor' })).toHaveAttribute('href', '/dashboard/first-timers/P1');
    expect(within(copies).getByRole('link', { name: 'Bola Ade' })).toHaveAttribute('href', '/dashboard/members/P2');
    expect(within(copies).getByText('Asked for no more emails')).toBeInTheDocument();
    expect(within(copies).getByText('No longer in the list')).toBeInTheDocument();
    expect(within(copies).getByText('Failed')).toBeInTheDocument();
  });

  test('says why a copy wasn’t allowed when it was due (the church off, or the sender no longer able)', async () => {
    open(
      aMessage({
        id: 'M4',
        recipients: [{ person: { id: 'P1', name: 'Ada Okafor' }, status: 'skipped', skip_reason: 'not_allowed', sent_at: null }],
      }),
    );

    const copies = await screen.findByRole('table', { name: 'Who it went to' });
    expect(within(copies).getByText('No longer allowed when it was due')).toBeInTheDocument();
  });

  test('says a welcome wasn’t sent because they’d been welcomed another way (final review)', async () => {
    open(
      aMessage({
        id: 'M5',
        recipients: [{ person: { id: 'P1', name: 'Ada Okafor' }, status: 'skipped', skip_reason: 'already_welcomed', sent_at: null }],
      }),
    );

    const copies = await screen.findByRole('table', { name: 'Who it went to' });
    expect(within(copies).getByText('Already welcomed')).toBeInTheDocument();
  });

  test('says a copy wasn’t sent because they declined follow-up (phase C)', async () => {
    open(
      aMessage({
        id: 'M6',
        recipients: [{ person: { id: 'P1', name: 'Ada Okafor' }, status: 'skipped', skip_reason: 'declined_follow_up', sent_at: null }],
      }),
    );

    const copies = await screen.findByRole('table', { name: 'Who it went to' });
    expect(within(copies).getByText('Declined follow-up')).toBeInTheDocument();
  });

  test('names declining follow-up in the church’s own words (phase M)', async () => {
    server.use(
      http.get(`${API}/follow-up/statuses`, () =>
        HttpResponse.json({ data: someFollowUpStatuses({ reasons: [{ key: 'declined_follow_up', label: 'Asked us to stop' }] }) }),
      ),
    );
    open(
      aMessage({
        id: 'M7',
        recipients: [{ person: { id: 'P1', name: 'Ada Okafor' }, status: 'skipped', skip_reason: 'declined_follow_up', sent_at: null }],
      }),
    );

    const copies = await screen.findByRole('table', { name: 'Who it went to' });
    expect(await within(copies).findByText('Asked us to stop')).toBeInTheDocument();
  });

  test('cancels a scheduled message', async () => {
    const scheduled = aMessage({ id: 'M2', status: 'scheduled', send_at: '2026-12-06T07:00:00Z', sent_at: null, recipients: [], can: { cancel: true } });
    let cancelled = false;
    server.use(
      http.post(`${API}/messages/M2/cancel`, () => {
        cancelled = true;
        return HttpResponse.json({ data: { ...scheduled, status: 'cancelled', can: { cancel: false } } });
      }),
    );
    const { user } = open(scheduled);

    await user.click(await screen.findByRole('button', { name: 'Cancel message' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel message' }));

    await waitFor(() => expect(cancelled).toBe(true));
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel message' })).not.toBeInTheDocument();
  });

  test('while it loads, it has the page’s shape: the banner, the strip, the message and the copies table', async () => {
    server.use(http.get(`${API}/messages/M3`, () => new Promise(() => {})));
    renderWithApp({ route: '/dashboard/messages/M3', session: aSession(), me: aFollowUpLeader() });

    const banner = (await screen.findByRole('heading', { level: 1, name: 'Message' })).closest('[data-skeleton-banner]');
    expect([...banner.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['How', 'Sent', 'From', 'To']);
    expect(banner.querySelector('[data-banner-labels]').children).toHaveLength(1);
    const strip = document.querySelector('[data-skeleton-strip]');
    expect(strip).toHaveAttribute('aria-hidden', 'true');
    const card = screen.getByText('Message', { selector: '[aria-hidden="true"] h2' }).closest('section');
    expect(card.querySelector('.bg-primary-100')).not.toBeNull();
    const caption = document.querySelector('[data-testid="table-skeleton"] caption');
    expect(caption).toHaveTextContent('Who it went to');
    expect(caption).not.toHaveClass('sr-only');
    expect(banner.compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(strip.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText('Summary')).not.toBeInTheDocument();
  });

  describe('a checklist by hand (round C2, spec 18.8)', () => {
    const ADA_ROW = '01JROWADA00000000000000000';
    const serveTicks = () => {
      const seen = [];
      const answer = (status, skip_reason) => async ({ request }) => {
        seen.push(new URL(request.url).pathname.replace('/api/v1', ''));
        const message = aChecklist();
        return HttpResponse.json({
          data: {
            ...message,
            status: 'sent',
            counts: { ...message.counts, to_send: 0, [status]: message.counts[status] + 1 },
            recipients: message.recipients.map((row) => (row.id === ADA_ROW ? { ...row, status, skip_reason, words: null, phone: null } : row)),
          },
        });
      };
      server.use(
        http.post(`${API}/messages/:message/recipients/:recipient/sent`, answer('sent', null)),
        http.post(`${API}/messages/:message/recipients/:recipient/skip`, answer('skipped', 'not_sent')),
      );
      return seen;
    };

    test('shows the words and each row, with Open WhatsApp, Sent and Skip for a row still to send', async () => {
      open(aChecklist());

      expect(await screen.findByRole('heading', { name: 'WhatsApp message' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Message' })).toHaveTextContent('Hello {first_name}, we missed you.');
      const rows = screen.getByRole('table', { name: 'Who to send it to' });
      expect(within(rows).getByRole('link', { name: 'WhatsApp Ada Okafor' })).toHaveAttribute(
        'href',
        'https://wa.me/2348031234567?text=Hello%20Ada%2C%20we%20missed%20you.',
      );
      expect(within(rows).getByRole('button', { name: 'Mark sent to Ada Okafor' })).toBeInTheDocument();
      expect(within(rows).getByRole('button', { name: 'Skip Ada Okafor' })).toBeInTheDocument();
      // Bola's is sent: nothing to do.
      expect(within(rows).queryByRole('button', { name: 'Mark sent to Bola Ade' })).not.toBeInTheDocument();
      expect(screen.getByText('1 sent, 1 to send', { exact: false })).toBeInTheDocument();
    });

    test('Sent ticks the row; the checklist is done once nothing is left', async () => {
      const seen = serveTicks();
      const { user } = open(aChecklist());

      await user.click(await screen.findByRole('button', { name: 'Mark sent to Ada Okafor' }));

      await waitFor(() => expect(seen).toEqual([`/messages/01JCHECKLIST00000000000000/recipients/${ADA_ROW}/sent`]));
      expect(await screen.findByText('Marked sent to Ada Okafor')).toBeInTheDocument();
      const rows = screen.getByRole('table', { name: 'Who to send it to' });
      await waitFor(() => expect(within(rows).queryByRole('button', { name: 'Mark sent to Ada Okafor' })).not.toBeInTheDocument());
      expect(within(rows).queryByText('To send')).not.toBeInTheDocument();
    });

    test('Skip leaves the row unsent, with why', async () => {
      const seen = serveTicks();
      const { user } = open(aChecklist());

      await user.click(await screen.findByRole('button', { name: 'Skip Ada Okafor' }));

      await waitFor(() => expect(seen).toEqual([`/messages/01JCHECKLIST00000000000000/recipients/${ADA_ROW}/skip`]));
      const rows = screen.getByRole('table', { name: 'Who to send it to' });
      expect(await within(rows).findByText('Not sent')).toBeInTheDocument();
    });

    test('a row that can’t go any more says why and can only be skipped (final review)', async () => {
      const seen = serveTicks();
      const [ada, bola] = aChecklist().recipients;
      const { user } = open(
        aChecklist({
          counts: { total: 3, pending: 0, to_send: 2, sent: 1, skipped: 0, failed: 0 },
          recipients: [
            { ...ada, words: null, phone: null, cant_send: 'declined_follow_up' },
            bola,
            { id: '01JROWGONE0000000000000000', person: null, status: 'to_send', skip_reason: null, sent_at: null, words: null, phone: null, cant_send: 'deleted' },
          ],
        }),
      );

      const rows = await screen.findByRole('table', { name: 'Who to send it to' });
      expect(within(rows).getByText('Declined follow-up')).toBeInTheDocument();
      expect(within(rows).getByText('No longer in the church’s list')).toBeInTheDocument();
      expect(within(rows).queryByRole('link', { name: 'WhatsApp Ada Okafor' })).not.toBeInTheDocument();
      expect(within(rows).queryByRole('button', { name: 'Mark sent to Ada Okafor' })).not.toBeInTheDocument();
      expect(within(rows).getByRole('button', { name: 'Skip someone no longer in the list' })).toBeInTheDocument();

      await user.click(within(rows).getByRole('button', { name: 'Skip Ada Okafor' }));

      await waitFor(() => expect(seen).toEqual([`/messages/01JCHECKLIST00000000000000/recipients/${ADA_ROW}/skip`]));
    });

    test('shows no ticks to someone who sees the checklist but didn’t write it', async () => {
      open(aChecklist({ can: { cancel: false, tick: false }, recipients: aChecklist().recipients.map((row) => ({ ...row, words: null, phone: null })) }));

      const rows = await screen.findByRole('table', { name: 'Who to send it to' });
      expect(within(rows).queryByRole('button', { name: /Mark sent/ })).not.toBeInTheDocument();
      expect(within(rows).queryByRole('link', { name: /Open WhatsApp/ })).not.toBeInTheDocument();
      expect(within(rows).getByText('To send')).toBeInTheDocument();
    });
  });
});
