import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aMessage, aMessageTemplate, aUnit, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// An email to everyone or to a group (phase Q, the owner's item 4, ADR 0049).

const ADMIN = aMe('admin', { account: { id: 'U1', name: 'Kemi Ade' } });
const TEMPLATE = aMessageTemplate({
  id: 'T1',
  name: 'Sunday reminder',
  subject: 'See you Sunday, {first_name}',
  body_html: '<p>Hi {first_name}, we meet at 8.</p>',
});
const COUNTS = {
  everyone: { total: 312, will_get: 290, left_out: { no_email: 15, emails_stopped: 5, declined_follow_up: 1, account_off: 1 } },
  unit: { total: 1, will_get: 1, left_out: {} },
  first_timers: { total: 4, will_get: 0, left_out: { no_email: 4 } },
};

function serve({ send } = {}) {
  const seen = { counted: [], bodies: [] };
  server.use(
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([TEMPLATE]))),
    http.get(`${API}/units`, () => HttpResponse.json(paginated([aUnit({ id: 'UN1', name: 'Media' }), aUnit({ id: 'UN2', name: 'Worship' })]))),
    http.get(`${API}/messages/audience`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      seen.counted.push(Object.fromEntries(query));
      return HttpResponse.json({ data: COUNTS[query.get('audience')] });
    }),
    http.post(`${API}/messages`, async ({ request }) => {
      const body = await request.json();
      seen.bodies.push(body);
      return send ? send(body) : HttpResponse.json({ data: aMessage({ id: 'M9', status: 'sending', audience: { kind: body.audience, unit: null } }) }, { status: 201 });
    }),
    http.get(`${API}/messages/M9/recipients`, () => HttpResponse.json(paginated([]))),
  );
  return seen;
}

const open = ({ me = ADMIN, search = '', recipients } = {}) =>
  renderWithApp({ route: { pathname: '/dashboard/messages/new', search, state: recipients ? { recipients } : null }, session: aSession(), me });

async function choose(user, label, option) {
  await user.click(await screen.findByRole('button', { name: label }));
  await user.click(await screen.findByRole('option', { name: option }));
}

async function write(user, subject = 'Sunday') {
  await user.type(screen.getByRole('textbox', { name: /Subject/ }), subject);
  await user.click(screen.getByRole('textbox', { name: 'Message' }));
  await user.keyboard('We meet at 8.');
}

describe('an email to a group', () => {
  test('an admin picks everyone, sees how many will get it and why others won’t, and confirms the number', async () => {
    const seen = serve();
    const { user, router } = open();

    await choose(user, /Who it goes to/, 'Everyone');
    expect(await screen.findByText('290 people will get it.')).toBeInTheDocument();
    expect(screen.getByText(/22 won’t/)).toHaveTextContent(/^22 won’t: no email address \(15\), asked for no more emails \(5\), .+ \(1\), account deactivated \(1\)\.$/);
    // One email for all: it goes by email, so there's no WhatsApp.
    expect(screen.queryByRole('radiogroup', { name: 'Send by' })).not.toBeInTheDocument();

    await write(user);
    await user.click(screen.getByRole('button', { name: 'Send now' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Send this to 290 people?' });
    expect(seen.bodies).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'Send to 290 people' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/M9'));
    expect(seen.bodies).toEqual([{ subject: 'Sunday', body_html: '<p>We meet at 8.</p>', audience: 'everyone', send_at: null }]);
  });

  test('one unit is chosen by name, and the address can choose it', async () => {
    const seen = serve();
    const { user } = open({ search: '?audience=unit&unit=UN2' });

    expect(await screen.findByText('1 person will get it.')).toBeInTheDocument();
    // The count can arrive before the list of units the name comes from.
    await waitFor(() => expect(screen.getByRole('button', { name: /Unit$/ })).toHaveTextContent('Worship'));
    expect(seen.counted).toContainEqual({ audience: 'unit', unit_id: 'UN2' });

    await write(user);
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send to 1 person' }));
    await waitFor(() => expect(seen.bodies).toHaveLength(1));
    expect(seen.bodies[0]).toMatchObject({ audience: 'unit', unit_id: 'UN2' });
  });

  test('asks who it goes to, and which unit, before anything is sent', async () => {
    const seen = serve();
    const { user } = open();

    await screen.findByRole('button', { name: /Who it goes to/ });
    await write(user);
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Choose who it goes to.')).toBeInTheDocument();

    await choose(user, /Who it goes to/, 'One unit');
    expect(screen.queryByText('Choose who it goes to.')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Choose a unit.')).toBeInTheDocument();
    expect(seen.bodies).toEqual([]);
  });

  test('a group nobody in can be emailed says so and sends nothing', async () => {
    const seen = serve();
    const { user } = open();

    await choose(user, /Who it goes to/, 'All first timers');
    expect(await screen.findByText('Nobody in this group can be emailed.')).toBeInTheDocument();
    await write(user);
    await user.click(screen.getByRole('button', { name: 'Send now' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(seen.bodies).toEqual([]);
  });

  test('a template keeps its first names and sign-in details in an email to a group', async () => {
    serve();
    const { user } = open({ search: '?audience=everyone' });

    await choose(user, /Start from a template/, 'Sunday reminder');

    expect(screen.getByRole('textbox', { name: /Subject/ })).toHaveValue('See you Sunday, {first_name}');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Insert' }));
    expect(screen.getByRole('menuitem', { name: /Their first name/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /How they sign in/ })).toBeInTheDocument();
  });

  test('the preview shows the sign-in paragraph as someone on their phone number sees it, and says who gets it without', async () => {
    serve();
    server.use(
      http.get(`${API}/message-templates`, () =>
        HttpResponse.json(paginated([aMessageTemplate({ id: 'T2', name: 'Sign in', subject: 'Sign in', body_html: '<p>Dear {first_name},</p><p>{sign_in_details}</p>' })])),
      ),
    );
    const { user } = open({ search: '?audience=everyone' });

    await choose(user, /Start from a template/, 'Sign in');

    const preview = screen.getByRole('region', { name: 'Preview for everyone' });
    expect(within(preview).getByText(/your phone number as your password/)).toBeInTheDocument();
    expect(within(preview).getByText('People with no sign-in get it without the sign-in paragraph.')).toBeInTheDocument();
  });

  test('the preview shows the sign-in paragraph before anyone is chosen', async () => {
    serve();
    server.use(
      http.get(`${API}/message-templates`, () =>
        HttpResponse.json(paginated([aMessageTemplate({ id: 'T2', name: 'Sign in', subject: 'Sign in', body_html: '<p>Dear {first_name},</p><p>{sign_in_details}</p>' })])),
      ),
    );
    const { user } = open();

    await choose(user, /Start from a template/, 'Sign in');

    const preview = screen.getByRole('region', { name: 'Preview for each person' });
    expect(within(preview).getByText(/your phone number as your password/)).toBeInTheDocument();
    expect(within(preview).getByText('People with no sign-in get it without the sign-in paragraph.')).toBeInTheDocument();
  });

  test('says why the sign-in paragraph is missing for someone with no sign-in, and nothing for people who all have one', async () => {
    serve();
    server.use(
      http.get(`${API}/message-templates`, () =>
        HttpResponse.json(paginated([aMessageTemplate({ id: 'T2', name: 'Sign in', subject: 'Sign in', body_html: '<p>Dear {first_name},</p><p>{sign_in_details}</p>' })])),
      ),
    );
    const { user } = open({
      recipients: [
        { id: 'P1', name: 'Ada Okafor', first_name: 'Ada', has_email: true, has_account: false },
        { id: 'P2', name: 'Bola Ade', first_name: 'Bola', has_email: true, has_account: true },
      ],
    });
    await choose(user, /Start from a template/, 'Sign in');

    const note = 'People with no sign-in get it without the sign-in paragraph.';
    const preview = screen.getByRole('region', { name: 'Preview for Ada' });
    expect(within(preview).queryByText(/You can sign in at/)).not.toBeInTheDocument();
    expect(within(preview).getByText(note)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Remove Ada Okafor/ }));
    expect(within(await screen.findByRole('region', { name: 'Preview for Bola' })).getByText(/You can sign in at/)).toBeInTheDocument();
    expect(screen.queryByText(note)).not.toBeInTheDocument();
  });

  test('sends the first names and sign-in details as written', async () => {
    const seen = serve();
    const { user } = open({ search: '?audience=everyone' });

    await screen.findByText('290 people will get it.');
    await choose(user, /Start from a template/, 'Sunday reminder');
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send to 290 people' }));

    await waitFor(() => expect(seen.bodies[0]).toMatchObject({ subject: 'See you Sunday, {first_name}', body_html: '<p>Hi {first_name}, we meet at 8.</p>', audience: 'everyone' }));
  });

  test('a refusal after confirming is shown on the page, and can be tried again', async () => {
    const seen = serve({
      send: () => HttpResponse.json({ message: 'x', code: 'validation_failed', errors: { audience: ['Nobody in this group can be emailed.'] } }, { status: 422 }),
    });
    const { user } = open({ search: '?audience=everyone' });

    await screen.findByText('290 people will get it.');
    await write(user);
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Send to 290 people' }));

    expect(await screen.findByText('Nobody in this group can be emailed.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(seen.bodies).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: /Subject/ })).toHaveValue('Sunday');
  });

  test('for later, it says when it goes, that it can be cancelled, and who won’t be in it', async () => {
    const seen = serve();
    const { user } = open({ search: '?audience=everyone' });

    await screen.findByText('290 people will get it.');
    await write(user);
    await user.click(screen.getByRole('radio', { name: 'Later' }));
    await user.click(screen.getByRole('button', { name: 'Schedule' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Schedule this for 290 people?' });
    expect(dialog).toHaveTextContent(/“Sunday” goes on .+ at 9:00 am, one email each\. You can cancel it on Messages until then\./);
    await user.click(within(dialog).getByRole('button', { name: 'Schedule for 290 people' }));
    await waitFor(() => expect(seen.bodies[0]?.send_at).toMatch(/ 09:00$/));
  });

  test('with people you choose, it says where to choose them', async () => {
    serve();
    const { user } = open();

    await choose(user, /Who it goes to/, 'People you choose');

    const main = within(screen.getByRole('main'));
    expect(main.getByRole('link', { name: 'First timers' })).toHaveAttribute('href', '/dashboard/first-timers');
    expect(main.getByRole('link', { name: 'Members' })).toHaveAttribute('href', '/dashboard/members');
  });

  test('a Follow-up member isn’t offered groups, whatever the address says', async () => {
    const seen = serve();
    open({ me: aMe('worker'), search: '?audience=everyone' });

    expect(await screen.findByText('Choose who to email')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Who it goes to/ })).not.toBeInTheDocument();
    expect(seen.counted).toEqual([]);
  });

  test('a count that can’t be loaded can be asked for again', async () => {
    serve();
    let tries = 0;
    server.use(
      http.get(`${API}/messages/audience`, () => {
        tries += 1;
        return tries < 2 ? HttpResponse.json({ message: 'x', code: 'server_error' }, { status: 500 }) : HttpResponse.json({ data: COUNTS.everyone });
      }),
    );
    const { user } = open({ search: '?audience=everyone' });

    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('290 people will get it.')).toBeInTheDocument();
  });
});
