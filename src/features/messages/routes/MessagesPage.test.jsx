import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aMeAs, aMessage, aMessageTemplate, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const SENT = aMessage({
  id: 'M1',
  subject: 'Welcome, {first_name}',
  counts: { total: 3, pending: 0, sent: 2, skipped: 1, failed: 0 },
});
const SCHEDULED = aMessage({
  id: 'M2',
  subject: 'Sunday service',
  status: 'scheduled',
  send_at: '2026-12-06T07:00:00Z',
  sent_at: null,
  counts: { total: 2, pending: 2, sent: 0, skipped: 0, failed: 0 },
  can: { cancel: true },
});

/** Serves the two lists and the templates; records cancels. */
function serve({ templates = [aMessageTemplate({ id: 'T1', name: 'Welcome' })] } = {}) {
  const seen = { cancelled: null, statuses: [], reset: null };
  server.use(
    http.get(`${API}/messages`, ({ request }) => {
      const status = new URL(request.url).searchParams.get('filter[status]');
      seen.statuses.push(status);
      return HttpResponse.json(paginated(status === 'scheduled' ? [SCHEDULED] : [SENT]));
    }),
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated(templates))),
    http.post(`${API}/messages/:id/cancel`, ({ params }) => {
      seen.cancelled = params.id;
      return HttpResponse.json({ data: { ...SCHEDULED, status: 'cancelled', can: { cancel: false } } });
    }),
    http.delete(`${API}/message-templates/:id`, () => new HttpResponse(null, { status: 204 })),
    http.post(`${API}/message-templates/:id/reset`, ({ params }) => {
      seen.reset = params.id;
      return HttpResponse.json({ data: templates.find((template) => template.id === params.id) });
    }),
  );
  return seen;
}

const open = (role = 'leader', route = '/dashboard/messages') => renderWithApp({ route, session: aSession(), me: aMeAs(role) });

describe('an admin’s messages (phase Q)', () => {
  test('start from New message, and a group’s says which group', async () => {
    server.use(
      http.get(`${API}/messages`, () => HttpResponse.json(paginated([aMessage({ id: 'M1', subject: 'Sunday', audience: { kind: 'unit', unit: { id: 'UN1', name: 'Media' } }, counts: { total: 12, pending: 0, to_send: 0, sent: 12, skipped: 0, failed: 0 } })]))),
    );
    renderWithApp({ route: '/dashboard/messages', session: aSession(), me: aMe('admin') });

    const table = await screen.findByRole('table', { name: 'Sent messages' });
    expect(within(table).getByText('Media, 12 people')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'New message' })).toHaveAttribute('href', '/dashboard/messages/new');
    // Choosing people starts there too, so the header keeps one way in.
    expect(screen.queryByRole('link', { name: 'Email members' })).not.toBeInTheDocument();
  });
});

describe('MessagesPage', () => {
  test('lists sent messages first, with how they went', async () => {
    const seen = serve();
    open();

    const table = await screen.findByRole('table', { name: 'Sent messages' });
    expect(within(table).getByRole('link', { name: 'Welcome, {first_name}' })).toHaveAttribute('href', '/dashboard/messages/M1');
    expect(within(table).getByText('3 people')).toBeInTheDocument();
    expect(within(table).getByText('2 sent, 1 skipped')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Sent', selected: true })).toBeInTheDocument();
    expect(seen.statuses).toContain('sent');
    // People are chosen on First timers or Members (phase O); the composer opens with them.
    expect(screen.getByRole('link', { name: 'Email first timers' })).toHaveAttribute('href', '/dashboard/first-timers');
    expect(screen.getByRole('link', { name: 'Email members' })).toHaveAttribute('href', '/dashboard/members');
  });

  test('cancels a scheduled message after asking', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('tab', { name: 'Scheduled' }));
    const table = await screen.findByRole('table', { name: 'Scheduled messages' });
    expect(within(table).getByText('Sunday service')).toBeInTheDocument();

    await user.click(within(table).getByRole('button', { name: 'Actions for Sunday service' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Cancel' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Cancel this message?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel message' }));

    await waitFor(() => expect(seen.cancelled).toBe('M2'));
    expect(await screen.findByText('Message cancelled')).toBeInTheDocument();
  });

  test('leaders edit and delete templates', async () => {
    serve();
    const { user, router } = open('leader', '/dashboard/messages?tab=templates');

    const table = await screen.findByRole('table', { name: 'Templates' });
    expect(within(table).getByRole('link', { name: 'Welcome' })).toHaveAttribute('href', '/dashboard/messages/templates/T1');
    expect(screen.getByRole('link', { name: 'New template' })).toHaveAttribute('href', '/dashboard/messages/templates/new');

    await user.click(within(table).getByRole('button', { name: 'Actions for Welcome' }));
    expect(await screen.findByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/templates/T1'));
  });

  test('workers see the templates they can start from, with nothing to change', async () => {
    serve();
    open('worker', '/dashboard/messages?tab=templates');

    const table = await screen.findByRole('table', { name: 'Templates' });
    expect(within(table).getByText('Welcome')).toBeInTheDocument();
    expect(within(table).queryByRole('link', { name: 'Welcome' })).not.toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: 'Actions for Welcome' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'New template' })).not.toBeInTheDocument();
  });

  test('an empty Sent tab says how to start', async () => {
    server.use(http.get(`${API}/messages`, () => HttpResponse.json(paginated([]))));
    open('worker');

    expect(await screen.findByText('No messages sent yet')).toBeInTheDocument();
    expect(
      screen.getByText('Choose people on First timers or Members, then pick Send email. You can send it by WhatsApp from there too.'),
    ).toBeInTheDocument();
    // The header's links go there; the empty tab doesn't repeat them.
    expect(screen.queryByRole('link', { name: 'Go to Follow-up' })).not.toBeInTheDocument();
  });
});

test('marks the welcomes a person sends, for evangelism, outreach and personal contacts (phase B)', async () => {
  serve({
    templates: [
      aMessageTemplate({ id: 'TE', name: 'Evangelism welcome', kind: 'evangelism_welcome', can_delete: false }),
      aMessageTemplate({ id: 'TO', name: 'Outreach welcome', kind: 'outreach_welcome', can_delete: false }),
      aMessageTemplate({ id: 'TP', name: 'Personal welcome', kind: 'personal_welcome', can_delete: false }),
    ],
  });
  open('leader', '/dashboard/messages?tab=templates');

  const table = await screen.findByRole('table', { name: 'Templates' });
  expect(within(table).getAllByText('You send it')).toHaveLength(3);
});

test('marks the app’s templates sent by themselves as their automations are set, and the rest as yours to send (phase C minors)', async () => {
  serve({
    templates: [
      aMessageTemplate({ id: 'TM', name: 'Welcome as a member', kind: 'member_welcome', can_delete: false, sent_by_itself: true }),
      aMessageTemplate({ id: 'TB', name: 'Birthday greeting', kind: 'birthday_greeting', can_delete: false, sent_by_itself: true }),
      aMessageTemplate({ id: 'TF', name: 'First-timer form welcome', kind: 'first_timer_welcome', can_delete: false, sent_by_itself: false }),
      aMessageTemplate({ id: 'T1', name: 'After the service' }),
    ],
  });
  open('leader', '/dashboard/messages?tab=templates');

  const table = await screen.findByRole('table', { name: 'Templates' });
  const [member, birthday, form, own] = within(table).getAllByRole('row').slice(1);
  expect(within(member).getByText('Sent by itself')).toBeInTheDocument();
  expect(within(birthday).getByText('Sent by itself')).toBeInTheDocument();
  expect(within(form).getByText('You send it')).toBeInTheDocument();
  expect(within(own).queryByText(/Sent by itself|You send it/)).not.toBeInTheDocument();
});

describe('the first-timer welcome among the templates (2E, ADR 0023)', () => {
  const WELCOME = aMessageTemplate({ id: 'TW', name: 'First-timer welcome', subject: 'Welcome to {church_name}', kind: 'first_timer_welcome', can_delete: false, sent_by_itself: true });

  test('comes first, marked as sent by itself, with Reset to the default and no Delete', async () => {
    const seen = serve({ templates: [WELCOME, aMessageTemplate({ id: 'T1', name: 'After FOL' })] });
    const { user } = open('leader', '/dashboard/messages?tab=templates');

    const table = await screen.findByRole('table', { name: 'Templates' });
    const [welcome, other] = within(table).getAllByRole('row').slice(1);
    expect(welcome).toHaveTextContent('First-timer welcome');
    expect(within(welcome).getByText('Sent by itself')).toBeInTheDocument();
    expect(within(other).queryByText('Sent by itself')).not.toBeInTheDocument();

    await user.click(within(welcome).getByRole('button', { name: 'Actions for First-timer welcome' }));
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual(['Edit', 'Reset to the default']);
    await user.click(screen.getByRole('menuitem', { name: 'Reset to the default' }));
    const confirm = await screen.findByRole('alertdialog', { name: 'Reset to the default?' });
    await user.click(within(confirm).getByRole('button', { name: 'Reset to the default' }));

    await waitFor(() => expect(seen.reset).toBe('TW'));
    expect(await screen.findByText('First-timer welcome reset to the default')).toBeInTheDocument();
  });

  test('marks the birthday greeting as one you send, with Reset to the default and no Delete (2F item 5; phase B)', async () => {
    const BIRTHDAY = aMessageTemplate({ id: 'TB', name: 'Birthday greeting', subject: 'Happy birthday, {first_name}!', kind: 'birthday_greeting', can_delete: false });
    const seen = serve({ templates: [WELCOME, BIRTHDAY, aMessageTemplate({ id: 'T1', name: 'After FOL' })] });
    const { user } = open('leader', '/dashboard/messages?tab=templates');

    const table = await screen.findByRole('table', { name: 'Templates' });
    const [, birthday, other] = within(table).getAllByRole('row').slice(1);
    expect(within(birthday).getByText('You send it')).toBeInTheDocument();
    expect(within(birthday).queryByText('Sent by itself')).not.toBeInTheDocument();
    expect(within(other).queryByText('You send it')).not.toBeInTheDocument();

    await user.click(within(birthday).getByRole('button', { name: 'Actions for Birthday greeting' }));
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual(['Edit', 'Reset to the default']);
    await user.click(screen.getByRole('menuitem', { name: 'Reset to the default' }));
    await user.click(within(await screen.findByRole('alertdialog', { name: 'Reset to the default?' })).getByRole('button', { name: 'Reset to the default' }));

    await waitFor(() => expect(seen.reset).toBe('TB'));
    expect(await screen.findByText('Birthday greeting reset to the default')).toBeInTheDocument();
  });

  test('opens the pictures for emails, for leaders and workers alike (phase B)', async () => {
    serve();
    server.use(http.get(`${API}/email-images`, () => HttpResponse.json(paginated([]))));
    const { user, router } = open('worker');

    await user.click(await screen.findByRole('link', { name: 'Images' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/images'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Images' })).toBeInTheDocument();
  });
});

test('lists a WhatsApp checklist by its channel, with how many are still to send (round C2)', async () => {
  serve();
  server.use(
    http.get(`${API}/messages`, () =>
      HttpResponse.json(paginated([aMessage({ id: 'M3', subject: null, channel: 'whatsapp', status: 'to_send', counts: { total: 3, pending: 0, to_send: 2, sent: 1, skipped: 0, failed: 0 } })])),
    ),
  );
  open();

  const table = await screen.findByRole('table', { name: 'Sent messages' });
  expect(within(table).getByRole('columnheader', { name: 'Message' })).toBeInTheDocument();
  expect(within(table).getByRole('link', { name: 'WhatsApp message' })).toHaveAttribute('href', '/dashboard/messages/M3');
  expect(within(table).getByText('To send')).toBeInTheDocument();
  expect(within(table).getByText('1 sent, 2 to send')).toBeInTheDocument();
});

test('says a message the app sent by itself is automatic (round C2)', async () => {
  serve();
  server.use(
    http.get(`${API}/messages`, () =>
      HttpResponse.json(paginated([aMessage({ id: 'M4', subject: 'Happy birthday, {first_name}!', automation: 'birthday_greeting', purpose: 'birthday', sender: null })])),
    ),
  );
  open();

  const table = await screen.findByRole('table', { name: 'Sent messages' });
  expect(within(table).getByText('Automatic')).toBeInTheDocument();
});
