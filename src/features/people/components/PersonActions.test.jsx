import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { aMeAs, aMessageTemplate, aPerson, aStopReason, aTimelineEntry, paginated, someFollowUpStatuses } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ID = aPerson().id;
const ALL_ALLOWED = { update: true, edit: true, reassign: true, stop: true, resume: true, delete: true };

/** Serves the person page; `action` answers the change endpoints and records what they were sent. */
const servePage = (
  person = aPerson(),
  action = (body) => HttpResponse.json({ data: { ...person, ...body } }),
) => {
  const seen = { method: null, path: null, body: null };
  const record = async ({ request }) => {
    seen.method = request.method;
    seen.path = new URL(request.url).pathname.replace('/api/v1', '');
    seen.body = await request.json().catch(() => null);
    return action(seen.body, seen.path);
  };
  server.use(
    http.get(`${API}/people/${ID}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${ID}/timeline`, () =>
      HttpResponse.json({ data: [aTimelineEntry()], links: {}, meta: { next_cursor: null } }),
    ),
    http.get(`${API}/people/assignees`, () =>
      HttpResponse.json(
        paginated([
          { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
          { id: 'U2', name: 'Bisi Ade' },
        ]),
      ),
    ),
    http.patch(`${API}/people/${ID}`, record),
    http.delete(`${API}/people/${ID}`, record),
    http.post(`${API}/people/${ID}/assignment`, record),
    http.post(`${API}/people/${ID}/stop`, record),
    http.post(`${API}/people/${ID}/resume`, record),
    http.post(`${API}/people/${ID}/integration`, record),
    http.post(`${API}/people/${ID}/reminders`, record),
    http.get(`${API}/people`, () => HttpResponse.json(paginated([]))),
  );
  return seen;
};

const open = (role = 'worker') =>
  renderWithApp({ route: `/dashboard/first-timers/${ID}`, session: aSession(), me: aMeAs(role) });

async function openMenu(user) {
  await user.click(await screen.findByRole('button', { name: 'More' }));
  return screen.findByRole('menu');
}

/** The visible buttons and links of the action bar, by name. */
const barNames = () =>
  Array.from(screen.getByRole('group', { name: 'Actions' }).querySelectorAll('a, button')).map(
    (control) => control.getAttribute('aria-label') ?? control.textContent,
  );

/** Opens the Message dialog from the action bar (round C2). */
async function openMessage(user) {
  await user.click(await screen.findByRole('button', { name: 'Message' }));
  return screen.findByRole('dialog', { name: 'Message Ada' });
}

/** Picks a template in the Message dialog's picker. */
async function pickTemplate(user, dialog, name) {
  await user.click(within(dialog).getByRole('button', { name: /Start from a template/ }));
  await user.click(await screen.findByRole('option', { name }));
}

/**
 * Serves the page for someone who may be messaged, the church's templates,
 * and the "Did you send it?" endpoint, recording what it was sent.
 */
const serveByHand = (
  answer = () => HttpResponse.json({ data: { id: '01JMESSAGE0000000000000000' } }, { status: 201 }),
  person = aPerson({ can: { ...aPerson().can, email: true } }),
) => {
  servePage(person);
  const sent = { body: null };
  server.use(
    http.get(`${API}/message-templates`, () =>
      HttpResponse.json(
        paginated([
          aMessageTemplate({ id: 'T1', name: 'Missed you', text: 'Hi *{first_name}*, we missed you. From {sender_first_name} at {church_name}.' }),
          aMessageTemplate({ id: 'T2', name: 'Birthday greeting', kind: 'birthday_greeting', text: 'Happy birthday, *{first_name}*!' }),
        ]),
      ),
    ),
    http.post(`${API}/people/${ID}/messages-by-hand`, async ({ request }) => {
      sent.body = await request.json();
      return answer();
    }),
  );
  return sent;
};

async function openEdit(user) {
  await user.click(await screen.findByRole('button', { name: 'Edit' }));
  return screen.findByRole('dialog');
}

async function pick(user, item) {
  const menu = await openMenu(user);
  await user.click(within(menu).getByRole('menuitem', { name: item }));
  return screen.findByRole(item === 'Delete permanently' ? 'alertdialog' : 'dialog');
}

describe('person page actions', () => {
  test('shows the everyday actions as buttons, and the rest under More in titled groups (2C item 18)', async () => {
    servePage();
    const { user } = open();

    await screen.findByRole('group', { name: 'Actions' });
    expect(barNames()).toEqual(['Record what happened', 'WhatsApp', 'Call', 'Edit', 'More']);
    const menu = await openMenu(user);
    expect(
      within(menu)
        .getAllByRole('group')
        .map((group) => group.querySelector('[role="presentation"], header')?.textContent),
    ).toEqual(['Follow-up']);
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Just visiting',
      'Currently travelling',
      'Moved away',
      'Joined another church',
      'Declined follow-up',
      'Not reachable',
    ]);
  });

  test('offers just visiting only for a first timer (phase C)', async () => {
    servePage(aPerson({ membership: 'member', source: null, journey_status: null }));
    const { user } = open();

    const menu = await openMenu(user);
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Currently travelling', 'Moved away', 'Joined another church', 'Declined follow-up', 'Not reachable']);
  });

  test('offers Resume follow-up instead of the stop statuses for someone stopped', async () => {
    servePage(aPerson({ stop_status: 'not_reachable', can: ALL_ALLOWED }));
    const { user } = open('admin');

    const menu = await openMenu(user);
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Reassign', 'Resume follow-up', 'Delete permanently']);
  });

  test('lets the worker they’re assigned to resume them (2C item 16)', async () => {
    servePage(aPerson({ stop_status: 'not_reachable', can: { update: true, stop: true, resume: true } }));
    const { user } = open('worker');

    await user.click(within(await openMenu(user)).getByRole('menuitem', { name: 'Resume follow-up' }));
    expect(await screen.findByRole('dialog', { name: 'Resume follow-up for Ada Okafor?' })).toBeInTheDocument();
  });

  test('offers Message, whose Email opens the composer for them (2C item 1, round C2)', async () => {
    servePage(aPerson({ email: 'ada@example.com', can: { ...aPerson().can, email: true } }));
    const { user, router } = open();

    await screen.findByRole('group', { name: 'Actions' });
    expect(barNames()).toEqual(['Record what happened', 'WhatsApp', 'Call', 'Message', 'Edit', 'More']);
    const dialog = await openMessage(user);
    expect(within(dialog).getAllByRole('radio').map((radio) => radio.closest('label').textContent)).toEqual(['WhatsApp', 'Email']);
    await user.click(within(dialog).getByRole('radio', { name: 'Email' }));
    await user.click(within(dialog).getByRole('button', { name: 'Write the email' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/new'));
    expect(router.state.location.state).toEqual({
      recipients: [{ id: ID, name: 'Ada Okafor', first_name: 'Ada', has_email: true, has_account: false }],
    });
  });

  test('sends a WhatsApp message from a template with their name, and records it once they say it went (round C2)', async () => {
    const sent = serveByHand();
    const { user } = open();

    const dialog = await openMessage(user);
    await pickTemplate(user, dialog, 'Missed you');
    const words = 'Hi *Ada*, we missed you. From Ada at GCCC Ojodu.';
    expect(within(dialog).getByRole('textbox', { name: 'Message' })).toHaveValue(words);
    const link = within(dialog).getByRole('link', { name: 'Open WhatsApp' });
    expect(link).toHaveAttribute('href', `https://wa.me/2348031234567?text=${encodeURIComponent(words).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`);
    expect(link).toHaveAttribute('target', '_blank');

    await user.click(link);
    const ask = await screen.findByRole('dialog', { name: 'Did you send it?' });
    expect(ask).toHaveTextContent('Say yes once your WhatsApp message to Ada has gone.');
    await user.click(within(ask).getByRole('button', { name: 'Yes, I sent it' }));

    await waitFor(() => expect(sent.body).toEqual({ channel: 'whatsapp', words, purpose: null }));
    expect(await screen.findByText('Recorded on Ada’s timeline')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('Not yet goes back to the words, and nothing is recorded', async () => {
    const sent = serveByHand();
    const { user } = open();

    const dialog = await openMessage(user);
    await user.type(within(dialog).getByRole('textbox', { name: 'Message' }), 'See you Sunday');
    await user.click(within(dialog).getByRole('link', { name: 'Open WhatsApp' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Did you send it?' })).getByRole('button', { name: 'Not yet' }));

    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue('See you Sunday');
    expect(sent.body).toBeNull();
  });

  test('asks for the words before opening WhatsApp, and shows why the API refused', async () => {
    serveByHand(() =>
      HttpResponse.json({ code: 'validation_failed', message: 'Invalid.', errors: { channel: ['Ada declined follow-up.'] } }, { status: 422 }),
    );
    const { user } = open();

    const dialog = await openMessage(user);
    await user.click(within(dialog).getByRole('link', { name: 'Open WhatsApp' }));
    expect(within(dialog).getByText('Write the message.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Did you send it?' })).not.toBeInTheDocument();

    await user.type(within(dialog).getByRole('textbox', { name: 'Message' }), 'Hello');
    await user.click(within(dialog).getByRole('link', { name: 'Open WhatsApp' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Did you send it?' })).getByRole('button', { name: 'Yes, I sent it' }));
    expect(await screen.findByText('Ada declined follow-up.')).toBeInTheDocument();
  });

  test('offers a birthday message under More, by hand from the birthday greeting or by email (phase B, round C2)', async () => {
    const sent = serveByHand(undefined, aPerson({ email: 'ada@example.com', birthday: { day: 7, month: 3 }, can: { ...aPerson().can, email: true } }));
    const { user, router } = open();

    const menu = await openMenu(user);
    expect(within(menu).getByRole('group', { name: 'Message' })).toBeInTheDocument();
    await user.click(within(menu).getByRole('menuitem', { name: 'Send birthday message' }));
    const dialog = await screen.findByRole('dialog', { name: 'Send Ada a birthday message' });
    await waitFor(() => expect(within(dialog).getByRole('textbox', { name: 'Message' })).toHaveValue('Happy birthday, *Ada*!'));
    await user.click(within(dialog).getByRole('link', { name: 'Open WhatsApp' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Did you send it?' })).getByRole('button', { name: 'Yes, I sent it' }));
    await waitFor(() => expect(sent.body).toEqual({ channel: 'whatsapp', words: 'Happy birthday, *Ada*!', purpose: 'birthday' }));

    await user.click(within(await openMenu(user)).getByRole('menuitem', { name: 'Send birthday message' }));
    const again = await screen.findByRole('dialog', { name: 'Send Ada a birthday message' });
    await user.click(within(again).getByRole('radio', { name: 'Email' }));
    await user.click(within(again).getByRole('button', { name: 'Write the email' }));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/new'));
    expect(router.state.location.search).toBe('?purpose=birthday&template=birthday_greeting');
  });

  test('offers their own birthday email under More, which leads back to their page (phase Q)', async () => {
    serveByHand(undefined, aPerson({ email: 'ada@example.com', birthday: { day: 7, month: 3 }, can: { ...aPerson().can, email: true } }));
    server.use(
      http.get(`${API}/people/${ID}/birthday-message`, () => HttpResponse.json({ data: null, meta: { next_birthday: '2027-03-07', send_time: '12:00 pm', greeting_on: true } })),
    );
    const { user, router } = open();

    const menu = await openMenu(user);
    expect(within(within(menu).getByRole('group', { name: 'Message' })).getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Send birthday message',
      'Personal birthday email',
    ]);
    await user.click(within(menu).getByRole('menuitem', { name: 'Personal birthday email' }));

    await waitFor(() => expect(pathOf(router)).toBe(`/dashboard/birthdays/${ID}`));
    expect(await screen.findByRole('link', { name: 'Back to Ada Okafor' })).toHaveAttribute('href', `/dashboard/first-timers/${ID}`);
  });

  test('offers no personal birthday email to someone it couldn’t reach (phase Q)', async () => {
    servePage(aPerson({ email: 'ada@example.com', emails_stopped_at: '2026-12-02T10:00:00Z', birthday: { day: 7, month: 3 }, can: { ...aPerson().can, email: true } }));
    const { user } = open();

    const menu = await openMenu(user);
    expect(within(menu).queryByRole('menuitem', { name: 'Personal birthday email' })).not.toBeInTheDocument();
  });

  test('offers no message without a birthday for the birthday one, or without a way to reach them (phase B, round C2)', async () => {
    servePage(aPerson({ phone: null, whatsapp: null, email: null, birthday: { day: 7, month: 3 }, can: { ...aPerson().can, email: true } }));
    const { user } = open();

    await screen.findByRole('group', { name: 'Actions' });
    expect(barNames()).not.toContain('Message');
    const menu = await openMenu(user);
    expect(within(menu).queryByRole('menuitem', { name: 'Send birthday message' })).not.toBeInTheDocument();
  });

  test('offers no Email once they asked for no more, and their card says so', async () => {
    servePage(
      aPerson({
        email: 'ada@example.com',
        emails_stopped_at: '2026-12-02T10:00:00Z',
        can: { ...aPerson().can, email: true },
      }),
    );
    const { user } = open();

    expect(await screen.findByText('Asked for no more emails')).toBeInTheDocument();
    const dialog = await openMessage(user);
    expect(within(dialog).queryByRole('radio', { name: 'Email' })).not.toBeInTheDocument();
  });

  test('offers no Email once their address bounced for good (phase Q)', async () => {
    servePage(
      aPerson({
        email: 'ada@example.com',
        email_bounced_at: '2026-12-16T08:00:00Z',
        can: { ...aPerson().can, email: true },
      }),
    );
    const { user } = open();

    const dialog = await openMessage(user);
    expect(within(dialog).queryByRole('radio', { name: 'Email' })).not.toBeInTheDocument();
  });

  test('offers no Edit for details the viewer may not change, such as an admin’s (final review)', async () => {
    servePage(aPerson({ can: { ...aPerson().can, update: true, edit: false, stop: false } }));
    open('worker');

    await screen.findByRole('group', { name: 'Actions' });
    expect(barNames()).toEqual(['Record what happened', 'WhatsApp', 'Call']);
  });

  test('has no buttons for a person the viewer can only look at', async () => {
    servePage(aPerson({ can: {} }));
    open('worker');

    await screen.findByRole('group', { name: 'Actions' });
    expect(barNames()).toEqual(['WhatsApp', 'Call']);
  });

  test('edits details and shows a 409 for a taken phone', async () => {
    const seen = servePage(aPerson(), (body) =>
      body.phone === '+2348090000001'
        ? HttpResponse.json(
            { message: 'Already added by Bisi Ade on 17 Nov 2026.', code: 'person_already_added' },
            { status: 409 },
          )
        : HttpResponse.json({ data: aPerson({ area: body.area }) }),
    );
    const { user } = open();

    let dialog = await openEdit(user);
    const area = within(dialog).getByLabelText('Area');
    await user.clear(area);
    await user.type(area, 'Agodi');
    await user.click(within(dialog).getByRole('button', { name: 'Save details' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(seen.body).toMatchObject({ area: 'Agodi', phone: '+2348031234567' });
    expect(await screen.findByText('Details saved.')).toBeInTheDocument();

    dialog = await openEdit(user);
    const phone = within(dialog).getByLabelText('Phone');
    await user.clear(phone);
    await user.type(phone, '0809 000 0001');
    await user.click(within(dialog).getByRole('button', { name: 'Save details' }));

    expect(await within(dialog).findByText('Already added by Bisi Ade on 17 Nov 2026.')).toBeInTheDocument();
  });

  test('edits a member’s "Member since" (round C2, spec 18.2)', async () => {
    const member = aPerson({ membership: 'member', source: null, journey_status: null, reached_on: null, member_since: '2026-12-01' });
    const seen = servePage(member);
    const { user } = open();

    const dialog = await openEdit(user);
    expect(within(dialog).getByRole('group', { name: 'Member since (optional)' })).toHaveTextContent('01/12/2026');
    await user.click(within(dialog).getByRole('button', { name: 'Clear Member since' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save details' }));
    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body).toMatchObject({ member_since: null });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('sends no "Member since" when editing a first timer (round C2)', async () => {
    const seen = servePage();
    const { user } = open();

    const dialog = await openEdit(user);
    expect(within(dialog).queryByRole('group', { name: /Member since/ })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Save details' }));
    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body).not.toHaveProperty('member_since');
  });

  test('reassigns to someone other than the current assignee', async () => {
    const seen = servePage(aPerson({ can: ALL_ALLOWED }), () =>
      HttpResponse.json({ data: aPerson({ can: ALL_ALLOWED, assigned_to: { id: 'U2', name: 'Bisi Ade' } }) }),
    );
    const { user } = open('leader');

    const dialog = await pick(user, 'Reassign');
    await user.click(within(dialog).getByRole('button', { name: /Assign to/ }));
    const options = (await screen.findAllByRole('option')).map((option) => option.textContent);
    expect(options).toEqual(['Bisi Ade']);
    await user.click(screen.getByRole('option', { name: 'Bisi Ade' }));
    await user.type(within(dialog).getByLabelText('Note (optional)'), 'Lives near Bisi');
    await user.click(within(dialog).getByRole('button', { name: 'Reassign' }));

    await waitFor(() => expect(seen.body).toEqual({ user_id: 'U2', note: 'Lives near Bisi' }));
    expect(seen.path).toBe(`/people/${ID}/assignment`);
    expect(await screen.findByText('Reassigned to Bisi Ade.')).toBeInTheDocument();
  });

  test('marks "Declined follow-up" with a note (phase C)', async () => {
    const seen = servePage();
    const { user } = open();

    const dialog = await pick(user, 'Declined follow-up');
    await user.type(within(dialog).getByLabelText('Note'), 'Said so on the phone');
    await user.click(within(dialog).getByRole('button', { name: 'Mark “Declined follow-up”' }));

    await waitFor(() => expect(seen.body).toEqual({ status: 'declined_follow_up', note: 'Said so on the phone' }));
    expect(seen.path).toBe(`/people/${ID}/stop`);
    expect(await screen.findByText('Marked “Declined follow-up”.')).toBeInTheDocument();
  });

  test('stops follow-up with a required note and a back-around date (phase C)', async () => {
    // Monday 7 December 2026, 10:00 in Lagos.
    vi.useFakeTimers({ now: new Date('2026-12-07T09:00:00Z'), toFake: ['Date'] });
    const seen = servePage();
    const { user } = open();

    const dialog = await pick(user, 'Currently travelling');
    await user.click(within(dialog).getByRole('button', { name: 'Mark “Currently travelling”' }));
    expect(await within(dialog).findByText('Add a note.')).toBeInTheDocument();
    expect(seen.body).toBeNull();

    await user.type(within(dialog).getByLabelText('Note'), 'Gone to Lagos for work');
    const [day] = within(within(dialog).getByRole('group', { name: /Back around on/ })).getAllByRole('spinbutton');
    await user.click(day);
    await user.keyboard('10012027');
    await user.click(within(dialog).getByRole('button', { name: 'Mark “Currently travelling”' }));

    await waitFor(() =>
      expect(seen.body).toEqual({ status: 'currently_travelling', note: 'Gone to Lagos for work', back_around_on: '2027-01-10' }),
    );
    expect(await screen.findByText('Marked “Currently travelling”.')).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('resumes someone who declined only with their consent (phase C)', async () => {
    const seen = servePage(aPerson({ stop_status: 'declined_follow_up', can: ALL_ALLOWED }), () =>
      HttpResponse.json({ data: aPerson({ can: ALL_ALLOWED }) }),
    );
    const { user } = open('leader');

    const dialog = await pick(user, 'Resume follow-up');
    await user.click(within(dialog).getByRole('button', { name: 'Resume follow-up' }));
    expect(await within(dialog).findByText('Confirm they agreed to be contacted again.')).toBeInTheDocument();
    expect(seen.body).toBeNull();

    await user.click(within(dialog).getByRole('checkbox', { name: 'They agreed to be contacted again' }));
    await user.click(within(dialog).getByRole('button', { name: 'Resume follow-up' }));

    await waitFor(() => expect(seen.body).toEqual({ consent: true, note: null }));
    expect(seen.path).toBe(`/people/${ID}/resume`);
    expect(await screen.findByText('Follow-up resumed.')).toBeInTheDocument();
  });

  test('resumes someone not reachable without a consent tick', async () => {
    const seen = servePage(aPerson({ stop_status: 'not_reachable', can: ALL_ALLOWED }), () =>
      HttpResponse.json({ data: aPerson({ can: ALL_ALLOWED }) }),
    );
    const { user } = open('leader');

    const dialog = await pick(user, 'Resume follow-up');
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Resume follow-up' }));

    await waitFor(() => expect(seen.body).toEqual({ note: null }));
  });

  test('makes a first timer a member with a reason (phase C)', async () => {
    const seen = servePage(aPerson({ can: { ...aPerson().can, integrate: true } }));
    const { user } = open('leader');

    const menu = await openMenu(user);
    expect(within(menu).getAllByRole('menuitem')[0]).toHaveTextContent('Make a member');
    await user.click(within(menu).getByRole('menuitem', { name: 'Make a member' }));
    const dialog = await screen.findByRole('dialog', { name: 'Make Ada Okafor a member' });
    await user.click(within(dialog).getByRole('button', { name: 'Make a member' }));
    expect(await within(dialog).findByText('Say why they’re a member now.')).toBeInTheDocument();
    expect(seen.body).toBeNull();

    await user.type(within(dialog).getByLabelText('Reason'), 'Comes every Sunday; her visits weren’t recorded.');
    await user.click(within(dialog).getByRole('button', { name: 'Make a member' }));

    await waitFor(() =>
      expect(seen.body).toEqual({ reason: 'Comes every Sunday; her visits weren’t recorded.' }),
    );
    expect(seen.path).toBe(`/people/${ID}/integration`);
    expect(await screen.findByText('Ada Okafor is now a member.')).toBeInTheDocument();
  });

  test('deletes only after the first name is typed', async () => {
    const seen = servePage(aPerson({ can: ALL_ALLOWED }), () => new HttpResponse(null, { status: 204 }));
    const { router, user } = open('admin');

    const dialog = await pick(user, 'Delete permanently');
    const confirm = within(dialog).getByRole('button', { name: 'Delete' });
    expect(confirm).toBeDisabled();

    await user.type(within(dialog).getByLabelText('Type Ada to confirm'), 'Ada');
    await user.click(confirm);

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/first-timers'));
    expect(seen.method).toBe('DELETE');
    expect(seen.body).toEqual({ confirm_first_name: 'Ada' });
    expect(await screen.findByText('Ada Okafor deleted.')).toBeInTheDocument();
  });

  test('a deleted member goes back to Members (phase O)', async () => {
    servePage(
      aPerson({ membership: 'member', journey_status: null, can: ALL_ALLOWED }),
      () => new HttpResponse(null, { status: 204 }),
    );
    const { router, user } = renderWithApp({
      route: `/dashboard/members/${ID}`,
      session: aSession(),
      me: aMeAs('admin'),
    });

    const dialog = await pick(user, 'Delete permanently');
    await user.type(within(dialog).getByLabelText('Type Ada to confirm'), 'Ada');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/members'));
  });
});

describe('reminding whoever follows them up', () => {
  const remindable = (overrides = {}) => aPerson({ can: { ...aPerson().can, remind: true }, ...overrides });

  test('offers Send a reminder under Follow-up when the API allows it', async () => {
    servePage(remindable());
    const { user } = open('leader');

    const menu = await openMenu(user);
    const followUp = within(menu).getByText('Follow-up').closest('section');
    expect(within(followUp).getByRole('menuitem', { name: 'Send a reminder' })).toBeInTheDocument();
  });

  test('leaves it out when the API doesn’t allow it', async () => {
    servePage(aPerson());
    const { user } = open('leader');

    const menu = await openMenu(user);
    expect(within(menu).queryByRole('menuitem', { name: /reminder|Reminded/ })).toBeNull();
  });

  test('sends the note to whoever follows them up, and names them', async () => {
    const seen = servePage(remindable(), () =>
      HttpResponse.json({
        data: remindable({ reminded_today: { by: { id: 'U2', name: 'Bisi Ade' }, at: '2026-12-21T10:00:00Z' } }),
      }),
    );
    const { user } = open('leader');

    const dialog = await pick(user, 'Send a reminder');
    expect(dialog).toHaveAccessibleName('Send a reminder about Ada');
    expect(within(dialog).getByText('To: Tunde Adebayo (follows Ada up)')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/^Note/), 'Please call before Sunday');
    await user.click(within(dialog).getByRole('button', { name: 'Send reminder' }));

    await waitFor(() => expect(seen.body).toEqual({ note: 'Please call before Sunday' }));
    expect(seen.path).toBe(`/people/${ID}/reminders`);
    expect(await screen.findByText('Reminder sent to Tunde Adebayo.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('sends no note when none is written', async () => {
    const seen = servePage(remindable());
    const { user } = open('leader');

    const dialog = await pick(user, 'Send a reminder');
    await user.click(within(dialog).getByRole('button', { name: 'Send reminder' }));

    await waitFor(() => expect(seen.body).toEqual({ note: null }));
  });

  test('shows who reminded them today in its place, and it can’t be chosen', async () => {
    servePage(remindable({ reminded_today: { by: { id: 'U2', name: 'Bisi Ade' }, at: '2026-12-21T10:00:00Z' } }));
    const { user } = open('leader');

    const menu = await openMenu(user);
    const reminded = within(menu).getByRole('menuitem', { name: 'Reminded today by Bisi Ade' });
    expect(reminded).toHaveAttribute('aria-disabled', 'true');
    await user.click(reminded);
    expect(screen.queryByRole('dialog', { name: 'Send a reminder about Ada' })).not.toBeInTheDocument();
  });

  test('shows why the API refused, and stays open', async () => {
    servePage(remindable(), () =>
      HttpResponse.json({ message: 'Bisi Ade reminded their follow-up person today.', code: 'already_reminded' }, { status: 409 }),
    );
    const { user } = open('leader');

    const dialog = await pick(user, 'Send a reminder');
    await user.click(within(dialog).getByRole('button', { name: 'Send reminder' }));

    expect(await within(dialog).findByText('Bisi Ade reminded their follow-up person today.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('the church’s own stop reasons (phase M)', () => {
  const custom = aStopReason({ label: 'Serving elsewhere', description: 'They serve with another ministry.' });
  const serveStatuses = () =>
    server.use(
      http.get(`${API}/follow-up/statuses`, () =>
        HttpResponse.json({
          data: someFollowUpStatuses({
            reasons: [
              { key: 'moved_away', label: 'Relocated' },
              { key: 'currently_travelling', label: 'Away' },
              { key: 'not_reachable', active: false },
              custom,
            ],
          }),
        }),
      ),
    );
  const menuItems = (menu) =>
    within(menu)
      .getAllByRole('menuitem')
      .map((item) => item.textContent);

  test('offers the reasons in use, in the church’s order and words', async () => {
    servePage();
    serveStatuses();
    const { user } = open();

    const menu = await openMenu(user);
    await waitFor(() => expect(menuItems(menu)).toContain('Serving elsewhere'));
    expect(menuItems(menu)).toEqual([
      'Just visiting',
      'Away',
      'Relocated',
      'Joined another church',
      'Declined follow-up',
      'Serving elsewhere',
    ]);
  });

  test('stops with the church’s own reason, saying what it means and what it does', async () => {
    const seen = servePage();
    serveStatuses();
    const { user } = open();

    await openMenu(user);
    await user.click(await screen.findByRole('menuitem', { name: 'Serving elsewhere' }));
    const dialog = await screen.findByRole('dialog', { name: 'Serving elsewhere' });
    expect(dialog).toHaveTextContent('They serve with another ministry. Their follow-up stops, and the Follow-up leaders are told.');
    expect(within(dialog).queryByRole('group', { name: /Back around on/ })).not.toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Note'), 'Joined a mission team');
    await user.click(within(dialog).getByRole('button', { name: 'Mark “Serving elsewhere”' }));

    await waitFor(() => expect(seen.body).toEqual({ status: custom.key, note: 'Joined a mission team' }));
  });

  test('a renamed reason keeps its rules: travelling under another name still asks when they’re back', async () => {
    servePage();
    serveStatuses();
    const { user } = open();

    await openMenu(user);
    await user.click(await screen.findByRole('menuitem', { name: 'Away' }));
    const dialog = await screen.findByRole('dialog', { name: 'Away' });
    expect(within(dialog).getByRole('group', { name: /Back around on/ })).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Their follow-up pauses.');
  });
});

describe('downloading a person’s data', () => {
  test('lets an admin save the file under the person’s name and today’s date', async () => {
    servePage(aPerson({ can: { ...ALL_ALLOWED, download_data: true } }));
    server.use(
      http.get(
        `${API}/people/${ID}/data`,
        () => new HttpResponse('xlsx', { headers: { 'Content-Type': 'application/octet-stream' } }),
      ),
    );
    URL.createObjectURL = vi.fn(() => 'blob:data');
    URL.revokeObjectURL = vi.fn();
    const saved = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      saved.push(this.download);
    });
    const { user } = open('admin');

    const menu = await openMenu(user);
    await user.click(within(menu).getByRole('menuitem', { name: 'Download PDF' }));

    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toMatch(/^Ada Okafor - data - \d{4}-\d{2}-\d{2}\.pdf$/);
    vi.restoreAllMocks();
  });

  test('isn’t offered without the right', async () => {
    servePage(aPerson({ can: ALL_ALLOWED }));
    const { user } = open('leader');

    const menu = await openMenu(user);
    expect(within(menu).queryByRole('menuitem', { name: 'Download PDF' })).toBeNull();
  });
});

describe('a person from the first-timer form', () => {
  test('says they came through the form, and shows their answers', async () => {
    servePage(
      aPerson({
        added_by: null,
        source: 'form',
        email: 'ada@example.com',
        first_timer: {
          birthday: null,
          occupation: null,
          student: null,
          born_again: null,
          heard_about: null,
          invited_by: null,
          visit_date: null,
          service_feedback: null,
          prayer_request: 'My exams',
          membership_interest: null,
          whatsapp_group: null,
        },
      }),
    );
    open();

    const about = await screen.findByRole('region', { name: 'About' });
    expect(about).toHaveTextContent('Added byThe first-timer form');
    expect(screen.getByRole('region', { name: 'First-timer answers' })).toHaveTextContent(
      'Prayer requestMy exams',
    );
  });
});
