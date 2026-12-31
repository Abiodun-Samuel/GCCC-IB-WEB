import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aBirthdayMessage, aMe, aMessageTemplate, aPerson, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// A person's own birthday email, in place of the general greeting (phase Q item 3).
const FIRST = { timeout: 10_000 };
const ID = '01JPERSONBOLA0000000000000';
const BOLA = aPerson({ id: ID, name: 'Bola Ade', membership: 'member', email: 'bola@example.com', birthday: { day: 20, month: 12, year: null } });
const GREETING = aMessageTemplate({
  id: '01JTEMPLATEBIRTHDAY0000000',
  name: 'Birthday greeting',
  kind: 'birthday_greeting',
  subject: 'Happy birthday, {first_name}!',
  body_html: '<p>Many happy returns from all of us at {church_name}.</p>',
});
const META = { next_birthday: '2026-12-20', send_time: '8:00 am', greeting_on: true };

/** Serves Bola, their waiting email (or none), the templates and the Birthdays list; records what's saved and deleted. */
function serve({ person = BOLA, message = null, meta = META, templates = [GREETING], answer } = {}) {
  const seen = { saved: [], deleted: 0 };
  server.use(
    http.get(`${API}/people/${ID}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${ID}/birthday-message`, () => HttpResponse.json({ data: message, meta })),
    http.put(`${API}/people/${ID}/birthday-message`, async ({ request }) => {
      const body = await request.json();
      seen.saved.push(body);
      if (answer) return answer();
      return HttpResponse.json({ data: aBirthdayMessage(body), meta });
    }),
    http.delete(`${API}/people/${ID}/birthday-message`, () => {
      seen.deleted += 1;
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated(templates))),
    http.post(`${API}/birthdays/search`, () => HttpResponse.json(paginated([], { greeting_on: true, send_time: '8:00 am' }))),
    http.post(`${API}/birthday-messages/search`, () => HttpResponse.json(paginated([], { greeting_on: true }))),
    http.get(`${API}/units`, () => HttpResponse.json(paginated([]))),
    http.get(`${API}/assignees`, () => HttpResponse.json(paginated([]))),
  );
  return seen;
}

const open = (state) =>
  renderWithApp({ route: { pathname: `/dashboard/birthdays/${ID}`, state }, session: aSession(), me: aMe('admin') });

describe('BirthdayEmailPage', () => {
  test('starts from the general greeting, shows it filled in for them, and saves it for their next birthday', async () => {
    const seen = serve();
    const { user, router } = open();

    expect(await screen.findByText('For Bola Ade on their birthday, Sun 20 Dec 2026 at 8:00 am, in place of the general greeting.', {}, FIRST)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Happy birthday, {first_name}!'));
    expect(screen.getByText('You can use {first_name}, {church_name}.')).toBeInTheDocument();
    const preview = screen.getByRole('region', { name: 'Preview for Bola' });
    expect(within(preview).getByText('Happy birthday, Bola!')).toBeInTheDocument();
    expect(await within(preview).findByText('Many happy returns from all of us at GCCC Ojodu.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved. Bola gets it on Sun 20 Dec at 8:00 am.')).toBeInTheDocument();
    expect(seen.saved).toEqual([{ subject: 'Happy birthday, {first_name}!', body_html: '<p>Many happy returns from all of us at {church_name}.</p>' }]);
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/birthdays'));
  });

  test('opens on the email waiting, says who last changed it, and can take it back after a check', async () => {
    const seen = serve({ message: aBirthdayMessage({ subject: 'Bola, you are a blessing' }) });
    const { user, router } = open({ from: '/dashboard/birthdays?month=2026-12' });

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Bola, you are a blessing'), FIRST);
    expect(screen.getByText('Last changed by Tunde Adebayo, 15 Dec 2026.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Birthdays' })).toHaveAttribute('href', '/dashboard/birthdays?month=2026-12');

    await user.click(screen.getByRole('button', { name: 'Use the general email' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Use the general email for Bola?' });
    expect(seen.deleted).toBe(0);
    await user.click(within(dialog).getByRole('button', { name: 'Use the general email' }));

    expect(await screen.findByText('Bola gets the general email.')).toBeInTheDocument();
    expect(seen.deleted).toBe(1);
    await waitFor(() => expect(router.state.location.search).toBe('?month=2026-12'));
  });

  test('leads back to the list with its filters, and nowhere else', async () => {
    serve();
    const { unmount } = open({ from: '/dashboard/birthdays?tab=personal&state=not_sent&membership=member&page=2' });
    expect(await screen.findByRole('link', { name: 'Back to Birthdays' }, FIRST)).toHaveAttribute('href', '/dashboard/birthdays?tab=personal&state=not_sent&membership=member&page=2');
    unmount();
    open({ from: '/dashboard/birthdays?month=//evil.example' });
    expect(await screen.findByRole('link', { name: 'Back to Birthdays' }, FIRST)).toHaveAttribute('href', '/dashboard/birthdays');
  });

  test('one that has gone is history: the next starts from the general greeting', async () => {
    serve({ message: aBirthdayMessage({ state: 'sent', sent_at: '2026-12-20T07:00:00Z', subject: 'Last year’s' }), meta: { ...META, next_birthday: '2027-12-20' } });
    open();

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Happy birthday, {first_name}!'), FIRST);
    expect(screen.queryByText(/Last changed by/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Use the general email' })).not.toBeInTheDocument();
  });

  test('one that didn’t go opens as it was written, to send on the next', async () => {
    serve({ message: aBirthdayMessage({ state: 'not_sent', subject: 'Bola, you are a blessing' }) });
    open();

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Bola, you are a blessing'), FIRST);
    expect(screen.getByText('This wasn’t sent on their last birthday. Save it to send it on the next.')).toBeInTheDocument();
  });

  test('with the general greeting off, says this is the only birthday email they get', async () => {
    serve({ meta: { ...META, greeting_on: false } });
    open();

    expect(
      await screen.findByText('For Bola Ade on their birthday, Sun 20 Dec 2026 at 8:00 am. The general greeting is off, so it’s the only birthday email they get.', {}, FIRST),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Use the general email' })).not.toBeInTheDocument();
  });

  test('without a birthday, says to add it on their page first', async () => {
    serve({ person: { ...BOLA, birthday: null }, meta: { ...META, next_birthday: null } });
    open();

    expect(await screen.findByText('No birthday on their page', {}, FIRST)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Bola’s page' })).toHaveAttribute('href', `/dashboard/members/${ID}`);
    expect(screen.queryByRole('textbox', { name: 'Subject' })).not.toBeInTheDocument();
  });

  test('asks for a subject and words before it saves', async () => {
    const seen = serve({ templates: [] });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Save' }, FIRST));

    expect(await screen.findByText('Write a subject.')).toBeInTheDocument();
    expect(screen.getByText('Write the message.')).toBeInTheDocument();
    expect(seen.saved).toEqual([]);
  });

  test('the server’s refusal shows on the form, what was written kept', async () => {
    serve({
      answer: () =>
        HttpResponse.json({ message: 'Add their birthday first.', code: 'validation_failed', errors: { birthday: ['Add their birthday first.'] } }, { status: 422 }),
    });
    const { user } = open();

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Happy birthday, {first_name}!'), FIRST);
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Add their birthday first.');
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Happy birthday, {first_name}!');
  });

  test('while it loads, the form and the preview have their places', async () => {
    server.use(http.get(`${API}/people/${ID}/birthday-message`, () => new Promise(() => {})), http.get(`${API}/people/${ID}`, () => new Promise(() => {})));
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Personal birthday email' }, FIRST)).toBeInTheDocument();
    const form = document.querySelector('[data-email-form-skeleton]');
    expect(form.querySelectorAll('[data-skeleton-field]')).toHaveLength(3);
    expect(document.querySelector('[data-preview-skeleton]')).not.toBeNull();
  });
});
