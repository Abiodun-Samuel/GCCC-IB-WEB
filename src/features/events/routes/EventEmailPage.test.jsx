import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aMessageTemplate, anEvent, anEventEmail, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Emailing everyone registered for an event (phase P; admins and super admins).
const FIRST = { timeout: 10_000 };
const ID = '01JEVENT000000000000000001';

/** Serves the event and its emails (those sent, and how many a new one would go to); records what's sent. */
function serve({ emails = [], wouldGoTo = 12, answer } = {}) {
  const seen = { bodies: [], emails };
  server.use(
    http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent() })),
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([aMessageTemplate({ name: 'Reminder', subject: 'See you soon, {first_name}', body_html: '<p>Come early, {first_name}.</p>' })]))),
    http.get(`${API}/events/${ID}/emails`, () => {
      const page = paginated(seen.emails);
      return HttpResponse.json({ ...page, meta: { ...page.meta, would_go_to: wouldGoTo } });
    }),
    http.post(`${API}/events/${ID}/emails`, async ({ request }) => {
      const body = await request.json();
      seen.bodies.push(body);
      if (answer) return answer();
      const sent = anEventEmail({ id: 'SENT', subject: body.subject, recipients: wouldGoTo, sent_at: null });
      seen.emails = [sent, ...seen.emails];
      return HttpResponse.json({ data: sent }, { status: 201 });
    }),
  );
  return seen;
}

const open = () => renderWithApp({ route: `/dashboard/events/${ID}/email`, session: aSession(), me: aMe('admin', { account: { name: 'Tolu Bello', first_name: 'Tolu' } }) });

async function writeFromTemplate(user) {
  await user.click(await screen.findByRole('button', { name: /Start from a template/ }, FIRST));
  await user.click(await screen.findByRole('option', { name: 'Reminder' }));
}

describe('EventEmailPage', () => {
  test('writes an email, shows it filled in, asks with how many, and sends it once', async () => {
    const seen = serve();
    const { user } = open();

    expect(await screen.findByText('Carol Night: one email to each of the 12 email addresses registered, signed by you.', {}, FIRST)).toBeInTheDocument();
    await writeFromTemplate(user);
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('See you soon, {first_name}');
    const preview = screen.getByRole('region', { name: 'Preview for Tolu' });
    expect(within(preview).getByText('See you soon, Tolu')).toBeInTheDocument();
    expect(await within(preview).findByText('Come early, Tolu.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Send to 12 email addresses?' });
    expect(seen.bodies).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('On its way to 12 email addresses.')).toBeInTheDocument();
    expect(seen.bodies).toEqual([{ subject: 'See you soon, {first_name}', body_html: '<p>Come early, {first_name}.</p>' }]);
    // The form starts afresh, and the email joins those sent.
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue(''));
    const sent = screen.getByRole('region', { name: 'Sent' });
    expect(await within(sent).findByText('See you soon, {first_name}')).toBeInTheDocument();
    expect(within(sent).getByText('Sending')).toBeInTheDocument();
  });

  test('a template that says how to sign in shows it, and who gets it without', async () => {
    serve();
    server.use(
      http.get(`${API}/message-templates`, () =>
        HttpResponse.json(paginated([aMessageTemplate({ name: 'Reminder', subject: 'Our app', body_html: '<p>We have an app.</p><p>{sign_in_details}</p>' })])),
      ),
    );
    const { user } = open();
    await writeFromTemplate(user);

    const preview = screen.getByRole('region', { name: 'Preview for Tolu' });
    expect(await within(preview).findByText(/You can sign in at/)).toBeInTheDocument();
    expect(within(preview).getByText('People with no sign-in get it without the sign-in paragraph.')).toBeInTheDocument();
  });

  test('asks for a subject and words before it asks to send', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Send' }, FIRST));

    expect(await screen.findByText('Write a subject.')).toBeInTheDocument();
    expect(screen.getByText('Write the message.')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(seen.bodies).toEqual([]);
  });

  test('lists those sent: the subject, its first words, to how many, who sent it and when', async () => {
    serve({ emails: [anEventEmail()] });
    open();

    expect(await screen.findByText('Come early', {}, FIRST)).toBeInTheDocument();
    const sent = screen.getByRole('region', { name: 'Sent' });
    expect(within(sent).getByRole('heading', { level: 2, name: 'Sent' })).toBeInTheDocument();
    expect(sent.querySelector('.bg-primary-100')).not.toBeNull();
    expect(within(sent).getByText('Doors open at 5 PM.')).toBeInTheDocument();
    expect(within(sent).getByText('To 12 email addresses, by Tolu Bello, 10 Dec 2026, 10:00 am')).toBeInTheDocument();
    expect(within(sent).queryByText('Sending')).not.toBeInTheDocument();
  });

  test('nobody to email: says why, with no form', async () => {
    serve({ wouldGoTo: 0 });
    open();

    expect(await screen.findByText('Nobody to email yet', {}, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Subject' })).not.toBeInTheDocument();
  });

  test('the server’s refusal shows on the form, what was written kept', async () => {
    serve({
      answer: () =>
        HttpResponse.json(
          { message: 'Nobody registered for this event can be emailed.', code: 'validation_failed', errors: { recipients: ['Nobody registered for this event can be emailed.'] } },
          { status: 422 },
        ),
    });
    const { user } = open();
    await writeFromTemplate(user);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Nobody registered for this event can be emailed.');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('See you soon, {first_name}');
  });

  test('while it loads, the form, the preview and the list have their places', async () => {
    server.use(http.get(`${API}/events/${ID}`, () => new Promise(() => {})), http.get(`${API}/events/${ID}/emails`, () => new Promise(() => {})));
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Email everyone registered' }, FIRST)).toBeInTheDocument();
    const form = document.querySelector('[data-email-form-skeleton]');
    expect(form.querySelectorAll('[data-skeleton-field]')).toHaveLength(3);
    expect(document.querySelector('[data-preview-skeleton]')).not.toBeNull();
    expect(document.querySelectorAll('[data-sent-skeleton]')).toHaveLength(2);
  });

  test('the registrations page leads here', async () => {
    serve();
    server.use(http.post(`${API}/events/${ID}/registrations/search`, () => HttpResponse.json(paginated([]))));
    renderWithApp({ route: `/dashboard/events/${ID}/registrations`, session: aSession(), me: aMe('admin') });

    expect(await screen.findByRole('link', { name: 'Email everyone' }, FIRST)).toHaveAttribute('href', `/dashboard/events/${ID}/email`);
  });
});
