import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { addDays, todayIn } from '@/lib/format/format';
import { aMe, aMessage, aMessageTemplate, anEmailImage, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ME = aMe('worker', { account: { id: 'U1', name: 'Tunde Adebayo' } });
const RECIPIENTS = [
  { id: 'P1', name: 'Ada Okafor', first_name: 'Ada', has_email: true },
  { id: 'P2', name: 'Bola Ade', first_name: 'Bola', has_email: false },
];
const TEMPLATE = aMessageTemplate({
  id: 'T1',
  name: 'Welcome',
  subject: 'Welcome, {first_name}',
  body_html: '<p>Hello {first_name}, thank you for visiting {church_name}.</p>',
});
const CREATED = aMessage({
  id: 'M9',
  subject: 'Welcome, {first_name}',
  counts: { total: 2, pending: 0, sent: 1, skipped: 1, failed: 0 },
  recipients: [
    { person: { id: 'P1', name: 'Ada Okafor' }, status: 'sent', skip_reason: null, sent_at: '2026-12-03T09:00:00Z' },
    { person: { id: 'P2', name: 'Bola Ade' }, status: 'skipped', skip_reason: 'no_email', sent_at: null },
  ],
});

/** Serves the templates; records what was sent. */
function serve({ created = CREATED } = {}) {
  const seen = { body: null };
  server.use(
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([TEMPLATE]))),
    http.post(`${API}/messages`, async ({ request }) => {
      seen.body = await request.json();
      return HttpResponse.json({ data: created }, { status: 201 });
    }),
  );
  return seen;
}

const open = (recipients = RECIPIENTS) =>
  renderWithApp({ route: { pathname: '/dashboard/messages/new', state: { recipients } }, session: aSession(), me: ME });

async function startFromTemplate(user) {
  await user.click(await screen.findByRole('button', { name: /Start from a template/ }));
  await user.click(await screen.findByRole('option', { name: 'Welcome' }));
}

describe('NewMessagePage', () => {
  test('sends now to the chosen people, then shows how it went', async () => {
    const seen = serve();
    const { user, router } = open();

    const to = await screen.findByRole('list', { name: 'To' });
    expect(within(to).getByText('Ada Okafor')).toBeInTheDocument();
    expect(within(to).getByText('Bola Ade')).toBeInTheDocument();
    expect(within(to).getByText('No email address')).toBeInTheDocument();

    await startFromTemplate(user);
    const preview = screen.getByRole('region', { name: 'Preview for Ada' });
    expect(within(preview).getByText('Welcome, Ada')).toBeInTheDocument();
    expect(within(preview).getByText('Hello Ada, thank you for visiting GCCC Ojodu.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send now' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body).toEqual({
      subject: 'Welcome, {first_name}',
      body_html: '<p>Hello {first_name}, thank you for visiting {church_name}.</p>',
      person_ids: ['P1', 'P2'],
      send_at: null,
    });
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/M9'));
    expect(await screen.findByText('Message sent')).toBeInTheDocument();
    const copies = await screen.findByRole('table', { name: 'Who it went to' });
    expect(within(copies).getByText('No email address')).toBeInTheDocument();
  });

  test('schedules it for a day and time in the church’s time', async () => {
    const seen = serve({ created: aMessage({ id: 'M9', status: 'scheduled', send_at: '2026-12-04T17:30:00Z', sent_at: null, recipients: [] }) });
    const { user } = open();

    await startFromTemplate(user);
    await user.click(screen.getByRole('radio', { name: 'Later' }));
    await user.click(screen.getByRole('button', { name: /Time/ }));
    await user.click(await screen.findByRole('option', { name: '6:30 pm' }));
    await user.click(screen.getByRole('button', { name: 'Schedule' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    const tomorrow = addDays(todayIn('Africa/Lagos'), 1);
    expect(seen.body.send_at).toBe(`${tomorrow} 18:30`);
    expect(await screen.findByText('Message scheduled')).toBeInTheDocument();
  });

  test('checks there is a subject and some words before sending', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Send now' }));

    expect(await screen.findByText('Write a subject.')).toBeInTheDocument();
    expect(screen.getByText('Write the message.')).toBeInTheDocument();
    expect(seen.body).toBeNull();
  });

  test('takes someone off, and with nobody left, says how to choose people', async () => {
    serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Remove Bola Ade' }));
    expect(within(screen.getByRole('list', { name: 'To' })).queryByText('Bola Ade')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Ada Okafor' }));

    expect(await screen.findByText('Choose who to email')).toBeInTheDocument();
    expect(screen.getByText(/On First timers or Members, tick the people to email/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to First timers' })).toHaveAttribute('href', '/dashboard/first-timers');
    expect(screen.getByRole('link', { name: 'Go to Members' })).toHaveAttribute('href', '/dashboard/members');
  });

  test('taking someone off keeps the keyboard in the list: on the next person, or the one before (2D, a 2C minor)', async () => {
    serve();
    const { user } = open([...RECIPIENTS, { id: 'P3', name: 'Chidi Eze', first_name: 'Chidi', has_email: true }]);

    await user.click(await screen.findByRole('button', { name: 'Remove Bola Ade' }));
    expect(screen.getByRole('button', { name: 'Remove Chidi Eze' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Remove Chidi Eze' }));
    expect(screen.getByRole('button', { name: 'Remove Ada Okafor' })).toHaveFocus();
  });

  test('opened without anyone chosen, it says how to choose people', async () => {
    serve();
    open([]);

    expect(await screen.findByText('Choose who to email')).toBeInTheDocument();
  });

  test('puts a picture from the library in the message, and the preview shows it (phase B, spec 17.4)', async () => {
    const seen = serve();
    const choir = anEmailImage({
      id: 'I2',
      file_name: 'Choir.png',
      url: 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/q_auto/v1/gccc/email-images/choir.png',
      width: 320,
    });
    server.use(http.get(`${API}/email-images`, () => HttpResponse.json(paginated([choir], { per_page: 30 }))));
    const { user } = open();

    await startFromTemplate(user);
    await user.click(screen.getByRole('button', { name: 'Picture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a picture' });
    await user.click(within(dialog).getByRole('tab', { name: 'Uploaded' }));
    await user.click(await within(dialog).findByRole('radio', { name: 'Choir.png' }));
    await user.type(within(dialog).getByRole('textbox', { name: /^Describe the picture/ }), 'The choir');
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const preview = screen.getByRole('region', { name: 'Preview for Ada' });
    expect(within(preview).getByRole('img', { name: 'The choir' })).toHaveAttribute('src', choir.url);
    await user.click(screen.getByRole('button', { name: 'Send now' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body.body_html).toContain(`<img src="${choir.url}" alt="The choir" width="320">`);
  });
});

const OUTREACH_WELCOME = aMessageTemplate({
  id: 'TO',
  name: 'Outreach welcome',
  subject: 'Thank you for joining us, {first_name}',
  body_html: '<p>Dear {first_name},</p><p>Connect with us on:<br>{social_links}</p><p>{sign_in_details}</p>',
  kind: 'outreach_welcome',
  can_delete: false,
});

test('offers every template to start from, the app’s own too: the church’s links fill in for any message (phase B)', async () => {
  serve();
  server.use(
    http.get(`${API}/message-templates`, () =>
      HttpResponse.json(
        paginated([
          aMessageTemplate({ id: 'TW', name: 'First-timer form welcome', kind: 'first_timer_welcome', can_delete: false }),
          aMessageTemplate({ id: 'TB', name: 'Birthday greeting', kind: 'birthday_greeting', can_delete: false }),
          TEMPLATE,
        ]),
      ),
    ),
  );
  const { user } = open();

  await user.click(await screen.findByRole('button', { name: /Start from a template/ }));
  expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
    'First-timer form welcome',
    'Birthday greeting',
    TEMPLATE.name,
  ]);
});

test('a welcome starts from their welcome, previews it as the first person gets it, and goes as a welcome (phase B)', async () => {
  const seen = serve();
  server.use(http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([TEMPLATE, OUTREACH_WELCOME]))));
  const me = aMe('worker', { account: { id: 'U1', name: 'Tunde Adebayo' }, church: { instagram_url: 'https://instagram.com/gccc' } });
  const { user } = renderWithApp({
    route: {
      pathname: '/dashboard/messages/new',
      search: '?purpose=welcome&template=outreach_welcome',
      state: { recipients: [{ ...RECIPIENTS[0], has_account: true }, RECIPIENTS[1]] },
    },
    session: aSession(),
    me,
  });

  expect(await screen.findByRole('heading', { level: 1, name: 'Send a welcome' })).toBeInTheDocument();
  const preview = await screen.findByRole('region', { name: 'Preview for Ada' });
  // A card with its heading by its round icon (design A).
  expect(within(preview).getByRole('heading', { level: 2, name: 'Preview for Ada' })).toBeInTheDocument();
  expect(preview.querySelector('.bg-primary-100')).not.toBeNull();
  expect(await within(preview).findByText('Thank you for joining us, Ada')).toBeInTheDocument();
  expect(within(preview).getByText(/Instagram:/)).toBeInTheDocument();
  expect(within(preview).getByText(/You can sign in at/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Start from a template/ })).toHaveTextContent('Outreach welcome');

  await user.click(screen.getByRole('button', { name: 'Send now' }));

  await waitFor(() => expect(seen.body).not.toBeNull());
  expect(seen.body).toEqual({
    subject: OUTREACH_WELCOME.subject,
    body_html: OUTREACH_WELCOME.body_html,
    person_ids: ['P1', 'P2'],
    send_at: null,
    purpose: 'welcome',
  });
});

test('a welcome for nobody says how to choose people waiting for it (phase B)', async () => {
  serve();
  renderWithApp({ route: { pathname: '/dashboard/messages/new', search: '?purpose=welcome', state: { recipients: [] } }, session: aSession(), me: ME });

  expect(await screen.findByText('Choose who to welcome')).toBeInTheDocument();
});

test('a birthday message starts from the birthday greeting and goes as one (phase B, spec 17.3)', async () => {
  const BIRTHDAY = aMessageTemplate({
    id: 'TB',
    name: 'Birthday greeting',
    subject: 'Happy birthday, {first_name}!',
    body_html: '<p>Happy birthday, {first_name}.</p>',
    kind: 'birthday_greeting',
    can_delete: false,
  });
  const seen = serve();
  server.use(http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([TEMPLATE, BIRTHDAY]))));
  const { user } = renderWithApp({
    route: { pathname: '/dashboard/messages/new', search: '?purpose=birthday&template=birthday_greeting', state: { recipients: [RECIPIENTS[0]] } },
    session: aSession(),
    me: ME,
  });

  expect(await screen.findByRole('heading', { level: 1, name: 'Send a birthday message' })).toBeInTheDocument();
  expect(await within(screen.getByRole('region', { name: 'Preview for Ada' })).findByText('Happy birthday, Ada!')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Send now' }));

  await waitFor(() => expect(seen.body).not.toBeNull());
  expect(seen.body).toMatchObject({ subject: BIRTHDAY.subject, body_html: BIRTHDAY.body_html, person_ids: ['P1'], purpose: 'birthday' });
});

test('takes only the purposes it knows', async () => {
  const seen = serve();
  const { user } = renderWithApp({
    route: { pathname: '/dashboard/messages/new', search: '?purpose=party', state: { recipients: [RECIPIENTS[0]] } },
    session: aSession(),
    me: ME,
  });

  expect(await screen.findByRole('heading', { level: 1, name: 'New message' })).toBeInTheDocument();
  await startFromTemplate(user);
  await user.click(screen.getByRole('button', { name: 'Send now' }));

  await waitFor(() => expect(seen.body).not.toBeNull());
  expect(seen.body).not.toHaveProperty('purpose');
});

describe('by WhatsApp, sent by hand (round C2, spec 18.8)', () => {
  test('makes a checklist from a template, previewing the first person’s words', async () => {
    const seen = serve();
    const { user, router } = open();

    await user.click(await screen.findByRole('radio', { name: 'WhatsApp' }));
    expect(screen.queryByRole('textbox', { name: 'Subject' })).not.toBeInTheDocument();
    // Nobody is flagged for having no email: it isn't going by email.
    expect(within(screen.getByRole('list', { name: 'To' })).queryByText('No email address')).not.toBeInTheDocument();
    await startFromTemplate(user);
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Hello {first_name}, thank you for visiting {church_name}.');
    const preview = screen.getByRole('region', { name: 'Preview for Ada' });
    expect(within(preview).getByRole('heading', { level: 2, name: 'Preview for Ada' })).toBeInTheDocument();
    expect(preview.querySelector('.bg-primary-100')).not.toBeNull();
    expect(within(preview).getByText('Hello Ada, thank you for visiting GCCC Ojodu.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Make the checklist' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body).toEqual({
      channel: 'whatsapp',
      words: 'Hello {first_name}, thank you for visiting {church_name}.',
      person_ids: ['P1', 'P2'],
    });
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/M9'));
    expect(await screen.findByText('Checklist made. Send each one from here.')).toBeInTheDocument();
  });

  test('asks for the words, and a birthday checklist goes as one', async () => {
    const seen = serve();
    const { user } = renderWithApp({
      route: { pathname: '/dashboard/messages/new', search: '?purpose=birthday', state: { recipients: [RECIPIENTS[0]] } },
      session: aSession(),
      me: ME,
    });

    const sendBy = await screen.findByRole('radiogroup', { name: 'Send by' });
    expect(within(sendBy).getAllByRole('radio').map((radio) => radio.closest('label').textContent)).toEqual(['Email', 'WhatsApp']);
    await user.click(screen.getByRole('radio', { name: 'WhatsApp' }));
    await user.click(screen.getByRole('button', { name: 'Make the checklist' }));
    expect(await screen.findByText('Write the message.')).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'Happy birthday, {{first_name}!');
    await user.click(screen.getByRole('button', { name: 'Make the checklist' }));
    await waitFor(() => expect(seen.body).toEqual({ channel: 'whatsapp', words: 'Happy birthday, {first_name}!', person_ids: ['P1'], purpose: 'birthday' }));
  });

  test('a welcome goes by email here; its WhatsApp is on the person’s page', async () => {
    serve();
    renderWithApp({
      route: { pathname: '/dashboard/messages/new', search: '?purpose=welcome', state: { recipients: RECIPIENTS } },
      session: aSession(),
      me: ME,
    });

    expect(await screen.findByRole('textbox', { name: 'Subject' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'WhatsApp' })).not.toBeInTheDocument();
  });

  test('a welcome doesn’t offer how they sign in (phase O)', async () => {
    serve();
    const { user } = renderWithApp({
      route: { pathname: '/dashboard/messages/new', search: '?purpose=welcome', state: { recipients: RECIPIENTS } },
      session: aSession(),
      me: ME,
    });

    await user.click(await screen.findByRole('textbox', { name: 'Message' }));
    await user.click(screen.getByRole('button', { name: 'Insert' }));
    expect(await screen.findByRole('menuitem', { name: /church’s name/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /sign in/ })).not.toBeInTheDocument();
  });
});
