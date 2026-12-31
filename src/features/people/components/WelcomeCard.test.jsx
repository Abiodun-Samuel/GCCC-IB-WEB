import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aPerson, aWelcome, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { whatsAppUrl } from '@/lib/format/phoneLinks';

const ID = 'P1';
const TEXT = 'Dear Ada,\n\nWe are glad you came & hope to see you again?';
const ADA = aPerson({
  id: ID,
  source: 'form',
  welcome_status: 'pending',
  phone: '+2348031234567',
  whatsapp: null,
});

/** Serves the person and their welcome, which changes as it's sent; records what was posted. */
function serve({ person = ADA, welcome = aWelcome({ text: TEXT }), after = null } = {}) {
  let current = welcome;
  const seen = { posted: null };
  server.use(
    http.get(`${API}/people/${ID}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${ID}/welcome`, () => HttpResponse.json({ data: current })),
    http.post(`${API}/people/${ID}/welcome`, async ({ request }) => {
      seen.posted = await request.json();
      current = after ?? current;
      return HttpResponse.json({ data: current });
    }),
  );
  return seen;
}

const open = () => renderWithApp({ route: `/dashboard/first-timers/${ID}`, session: aSession(), me: aMe('worker') });
const card = () => screen.findByRole('region', { name: 'Welcome' });

describe('WelcomeCard (2E, ADR 0023)', () => {
  test('a first timer not welcomed yet: WhatsApp opens with the welcome written in', async () => {
    serve();
    open();

    const welcome = await card();
    expect(await within(welcome).findByText('Not welcomed yet')).toBeInTheDocument();
    const whatsApp = within(welcome).getByRole('link', { name: 'WhatsApp' });
    expect(whatsApp).toHaveAttribute('href', whatsAppUrl('+2348031234567', TEXT));
    expect(whatsApp).toHaveAttribute('target', '_blank');
    expect(whatsApp).toHaveAttribute('rel', 'noopener noreferrer');
    // The app doesn't do texts (ADR 0061).
    expect(within(welcome).getAllByRole('link')).toHaveLength(1);
    expect(within(welcome).queryByRole('button', { name: 'Edit and email' })).not.toBeInTheDocument();
  });

  test('waiting to be welcomed is a strip with an amber edge, its words and its buttons (design A)', async () => {
    serve();
    open();

    const welcome = await card();
    expect(await within(welcome).findByText('Not welcomed yet')).toHaveClass('font-semibold');
    expect(welcome).toHaveClass('border-l-4', 'border-l-warning-solid');
    expect(welcome.querySelector('[aria-hidden="true"].bg-warning-soft svg')).not.toBeNull();
    expect(within(welcome).getByRole('link', { name: 'WhatsApp' })).toBeInTheDocument();
  });

  test('once welcomed, the strip has a green edge and says how', async () => {
    serve({
      welcome: aWelcome({
        status: 'whatsapp',
        welcomed_at: '2026-12-03T10:00:00Z',
        welcomed_by: { id: 'U9', name: 'Wale Bello' },
        can: { email: false, mark: false },
      }),
    });
    open();

    const welcome = await card();
    expect(await within(welcome).findByText('Welcomed by WhatsApp by Wale Bello, 3 Dec 2026')).toBeInTheDocument();
    expect(welcome).toHaveClass('border-l-success-solid');
    expect(welcome.querySelector('[aria-hidden="true"].bg-success-soft svg')).not.toBeNull();
  });

  test('WhatsApp goes to their WhatsApp number when they have one', async () => {
    serve({ person: { ...ADA, whatsapp: '+2348090000003' } });
    open();

    const welcome = await card();
    expect(await within(welcome).findByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
      'href',
      whatsAppUrl('+2348090000003', TEXT),
    );
  });

  test('“Did you send it?” Yes records the welcome; the card then says who sent it and when', async () => {
    const seen = serve({
      after: aWelcome({
        status: 'whatsapp',
        welcomed_at: '2026-12-03T10:00:00Z',
        welcomed_by: { id: 'U1', name: 'Wale Bello' },
        can: { email: false, mark: false },
      }),
    });
    const { user } = open();

    await user.click(await within(await card()).findByRole('link', { name: 'WhatsApp' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Did you send it?' });
    await user.click(within(ask).getByRole('button', { name: 'Yes' }));

    await waitFor(() => expect(seen.posted).toEqual({ channel: 'whatsapp' }));
    expect(
      await within(await card()).findByText('Welcomed by WhatsApp by Wale Bello, 3 Dec 2026'),
    ).toBeInTheDocument();
  });

  test('“Did you send it?” No leaves them as they were', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await within(await card()).findByRole('link', { name: 'WhatsApp' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Did you send it?' });
    await user.click(within(ask).getByRole('button', { name: 'No' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(seen.posted).toBeNull();
    expect(within(await card()).getByText('Not welcomed yet')).toBeInTheDocument();
  });

  test('opens their welcome to edit and email, when it can go, after a failed email too (phase B)', async () => {
    const seen = serve({
      person: { ...ADA, email: 'ada@example.com', has_account: true },
      welcome: aWelcome({ status: 'email_failed', text: TEXT, can: { email: true, mark: true } }),
    });
    server.use(http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([]))));
    const { user, router } = open();

    const welcome = await card();
    expect(await within(welcome).findByText('The welcome email couldn’t be sent.')).toBeInTheDocument();
    await user.click(within(welcome).getByRole('button', { name: 'Edit and email' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Send a welcome' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?purpose=welcome&template=first_timer_welcome');
    expect(within(screen.getByRole('list', { name: 'To' })).getByText('Ada Okafor')).toBeInTheDocument();
    expect(seen.posted).toBeNull();
  });

  test('an emailed welcome is one line', async () => {
    serve({
      welcome: aWelcome({
        status: 'emailed',
        welcomed_at: '2026-12-03T10:00:00Z',
        text: TEXT,
        can: { email: false, mark: false },
      }),
    });
    open();

    const welcome = await card();
    expect(await within(welcome).findByText('Welcome email sent, 3 Dec 2026')).toBeInTheDocument();
    expect(within(welcome).queryByRole('link')).not.toBeInTheDocument();
  });

  test('isn’t there for a member, or someone from before the welcome', async () => {
    serve({ person: { ...ADA, membership: 'member', source: null, welcome_status: null } });
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Welcome' })).not.toBeInTheDocument();
  });

  // On first load the whole page waits for the welcome (PersonPage.test: “the page appears whole”).
  test('tried again after failing to load, it has the card’s shape: its title, a line and the buttons', async () => {
    serve();
    let failing = true;
    server.use(
      http.get(`${API}/people/${ID}/welcome`, () =>
        failing ? HttpResponse.json({ message: 'Server error' }, { status: 500 }) : new Promise(() => {}),
      ),
    );
    const { user } = open();

    const welcome = await card();
    const tryAgain = await within(welcome).findByRole('button', { name: 'Try again' });
    failing = false;
    await user.click(tryAgain);
    await waitFor(() => expect(welcome.querySelector('[data-skeleton-line]')).not.toBeNull());
    expect(welcome.querySelectorAll('[data-skeleton-button]')).toHaveLength(2);
  });
});
