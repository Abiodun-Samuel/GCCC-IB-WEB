import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe, aMessage, aMessageTemplate, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// An email to a list of addresses (the owner, 2026-12-29, ADR 0064).

const ADMIN = aMe('admin', { account: { id: 'U1', name: 'Kemi Ade' } });
const entry = (email, more = {}) => ({ email, first_name: null, person: null, skip_reason: null, ...more });
const found = (emails, more = {}) => ({ emails, problems: [], problem_count: 0, repeated: 0, ...more });

function serve({ check, send } = {}) {
  const seen = { checked: [], bodies: [] };
  server.use(
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([aMessageTemplate({ id: 'T1', name: 'Hello', subject: 'Hello {first_name}', body_html: '<p>Dear {first_name},</p>' })]))),
    http.post(`${API}/messages/email-list`, async ({ request }) => {
      // A form's body can't be read here (jsdom): that it's one is enough.
      const isFile = request.headers.get('content-type').startsWith('multipart/form-data');
      const body = isFile ? 'a file' : await request.json();
      seen.checked.push(body);
      return check(isFile ? 'file' : 'text', body);
    }),
    http.post(`${API}/messages`, async ({ request }) => {
      seen.bodies.push(await request.json());
      return send ? send() : HttpResponse.json({ data: aMessage({ id: 'M9', status: 'sending', audience: { kind: 'email_list', unit: null } }) }, { status: 201 });
    }),
    http.get(`${API}/messages/M9/recipients`, () => HttpResponse.json(paginated([]))),
  );
  return seen;
}

const answer = (data) => HttpResponse.json({ data });
const refusal = (errors) => HttpResponse.json({ message: 'Invalid.', code: 'validation_failed', errors }, { status: 422 });

async function openList() {
  const app = renderWithApp({ route: '/dashboard/messages/new', session: aSession(), me: ADMIN });
  await app.user.click(await screen.findByRole('button', { name: /Who it goes to/ }));
  await app.user.click(await screen.findByRole('option', { name: 'A list of emails' }));
  return app;
}

const typeEmails = async (user, words) => {
  await user.click(screen.getByRole('textbox', { name: 'Email addresses' }));
  await user.paste(words);
};
const addThem = (user) => user.click(screen.getByRole('button', { name: 'Add to the list' }));

async function write(user) {
  await user.type(screen.getByRole('textbox', { name: /Subject/ }), 'Sunday');
  await user.click(screen.getByRole('textbox', { name: 'Message' }));
  await user.keyboard('We meet at 8.');
}

describe('an email to a list of addresses', () => {
  test('an admin types some, uploads the rest, sees who won’t get it, ticks that they agreed and confirms the number', async () => {
    const seen = serve({
      check: (from) =>
        answer(
          from === 'text'
            ? found([entry('ada@example.com', { person: { id: 'P1', name: 'Ada Obi', membership: 'member' } }), entry('ben@example.com', { first_name: 'Ben' })])
            : found([entry('ben@example.com'), entry('chi@example.com', { skip_reason: 'emails_stopped' })], { problems: [{ row: 4, value: 'dan.example.com' }], problem_count: 1 }),
        ),
    });
    const { user, router } = await openList();

    await typeEmails(user, 'ada@example.com, Ben <ben@example.com>');
    await addThem(user);
    expect(await screen.findByText('2 addresses added.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Email addresses' })).toHaveValue('');
    expect(screen.getByText('That’s everyone on the list.')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'The list' });
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['ada@example.comAda Obi', 'ben@example.comBen']);

    await user.upload(document.querySelector('input[type="file"]'), new File(['x'], 'visitors.csv', { type: 'text/csv' }));
    expect(await screen.findByText('1 address added. 1 was on the list already.')).toBeInTheDocument();
    expect(screen.getByText('This isn’t an email address, so it’s left out: dan.example.com (row 4).')).toBeInTheDocument();
    expect(screen.getByText('2 people will get it.')).toBeInTheDocument();
    expect(screen.getByText('1 won’t: asked for no more emails (1).')).toBeInTheDocument();
    // Whoever won't get it comes first.
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('chi@example.comAsked for no more emails');
    expect(seen.checked).toEqual([{ text: 'ada@example.com, Ben <ben@example.com>' }, 'a file']);

    await write(user);
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Confirm everyone on this list agreed to be emailed.')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'All 3 people on this list agreed to be emailed by the church' }));
    expect(screen.queryByText('Confirm everyone on this list agreed to be emailed.')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Send this to 2 people?' });
    expect(seen.bodies).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'Send to 2 people' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/M9'));
    expect(seen.bodies).toEqual([
      {
        subject: 'Sunday',
        body_html: '<p>We meet at 8.</p>',
        audience: 'email_list',
        emails: [
          { email: 'ada@example.com', first_name: null },
          { email: 'ben@example.com', first_name: 'Ben' },
          { email: 'chi@example.com', first_name: null },
        ],
        consent: true,
        send_at: null,
      },
    ]);
  });

  test('asks for the tick again when more is added, takes one off, and clears', async () => {
    serve({ check: (_, body) => answer(found([entry(body.text)])) });
    const { user } = await openList();

    await typeEmails(user, 'ada@example.com');
    await addThem(user);
    await user.click(await screen.findByRole('checkbox', { name: 'They agreed to be emailed by the church' }));
    await typeEmails(user, 'ben@example.com');
    await addThem(user);
    expect(await screen.findByRole('checkbox', { name: 'All 2 people on this list agreed to be emailed by the church' })).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Remove ada@example.com' }));
    expect(screen.getByText('1 person will get it.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear the list' }));
    expect(screen.queryByRole('list', { name: 'The list' })).not.toBeInTheDocument();
  });

  test('says what’s missing before anything is sent: an empty list, words not added, nobody who can be emailed', async () => {
    const seen = serve({ check: () => answer(found([entry('chi@example.com', { skip_reason: 'bad_address' })])) });
    const { user } = await openList();
    await write(user);

    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Add an email address, or upload a list.')).toBeInTheDocument();
    await addThem(user);
    expect(screen.getByText('Type an email address.')).toBeInTheDocument();

    await typeEmails(user, 'chi@example.com');
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Add what you typed to the list, or clear it.')).toBeInTheDocument();

    await addThem(user);
    expect(await screen.findByText('Nobody on this list can be emailed.')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /agreed to be emailed/ }));
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(seen.bodies).toEqual([]);
  });

  test('refuses the wrong kind of file at once, and shows what the API says of one it can’t use', async () => {
    const seen = serve({ check: () => refusal({ file: ['We found no email addresses in this file.'] }) });
    const { user } = await openList();
    const input = document.querySelector('input[type="file"]');

    // The picker offers only lists; a file can still be dropped on it by its name.
    input.removeAttribute('accept');
    await user.upload(input, new File(['x'], 'list.pdf', { type: 'application/pdf' }));
    expect(await screen.findByText('Choose an .xlsx, .csv or .txt file.')).toBeInTheDocument();
    expect(seen.checked).toEqual([]);

    await user.upload(input, new File(['x'], 'list.csv', { type: 'text/csv' }));
    expect(await screen.findByText('We found no email addresses in this file.')).toBeInTheDocument();
  });

  test('keeps the list when the API refuses the email, and says why', async () => {
    serve({ check: () => answer(found([entry('ada@example.com')])), send: () => refusal({ emails: ['Nobody on this list can be emailed.'] }) });
    const { user } = await openList();
    await typeEmails(user, 'ada@example.com');
    await addThem(user);
    await user.click(await screen.findByRole('checkbox', { name: /agreed to be emailed/ }));
    await write(user);

    await user.click(screen.getByRole('button', { name: 'Send now' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send to 1 person' }));

    expect(await screen.findByText('Nobody on this list can be emailed.')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'The list' })).toBeInTheDocument();
  });

  test('says what someone with no first name is called, and leaves sign-in details off the menu', async () => {
    serve({ check: () => answer(found([])) });
    const { user } = await openList();

    await user.click(screen.getByRole('button', { name: /Start from a template/ }));
    await user.click(await screen.findByRole('option', { name: 'Hello' }));

    const preview = screen.getByRole('region', { name: 'Preview for everyone' });
    expect(within(preview).getByText('Anyone we have no first name for is called “friend”.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Insert' }));
    expect(screen.getByRole('menuitem', { name: /Their first name/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /How they sign in/ })).not.toBeInTheDocument();
  });

  test('is offered to admins only', async () => {
    serve({});
    renderWithApp({ route: '/dashboard/messages/new', session: aSession(), me: aFollowUpLeader() });

    expect(await screen.findByText('Choose who to email')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Who it goes to/ })).not.toBeInTheDocument();
  });
});
