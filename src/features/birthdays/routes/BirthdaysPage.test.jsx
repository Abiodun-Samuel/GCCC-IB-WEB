import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aBirthday, aBirthdayMessage, aMe, aPerson, aPersonalEmail, aUnit, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Birthdays, the email each gets, and the personal ones in one place (phase Q item 3; ADR 0059).
const FIRST = { timeout: 10_000 };
const TOBI = '01JPERSONTOBI0000000000000';
const BOLA = '01JPERSONBOLA0000000000000';
const UNIT = '01JUNITCHOIR00000000000000';

const ROWS = [
  aBirthday({ person: { id: '01JPERSONNGOZI000000000000', name: 'Ngozi Eze', membership: 'first_timer' }, date: '2026-12-02', email: null, why: 'no_email' }),
  aBirthday({ person: { id: BOLA, name: 'Bola Ade', membership: 'member' }, date: '2026-12-07' }),
  aBirthday({ person: { id: TOBI, name: 'Tobi Ade', membership: 'member' }, date: '2026-12-17', email: 'personal', personal: aPersonalEmail(), assigned_to: { id: '01JACCOUNT0000000000000000', name: 'Grace Bello' } }),
  aBirthday({ person: { id: '01JPERSONKEMI0000000000000', name: 'Kemi Eze', membership: 'member' }, date: '2026-12-25', email: null, why: 'follow_up_stopped' }),
];

/** Serves the birthdays of December 2026 or the days ahead, and the personal emails; records what's asked for and what's taken back. */
function serve({ rows = ROWS, greetingOn = true, answer, emails = [], waiting = 0, message = aBirthdayMessage() } = {}) {
  const seen = { asked: [], emails: [], deleted: [] };
  const reply = (page, items, meta) =>
    HttpResponse.json(paginated(items, { current_page: page ?? 1, last_page: 2, greeting_on: greetingOn, ...meta }));
  server.use(
    http.post(`${API}/birthdays/search`, async ({ request }) => {
      const body = await request.json();
      seen.asked.push(body);
      if (answer) return answer();
      const items = body.when || body.month === '2026-12' ? rows : [];
      return reply(body.page, items, { last_page: items.length ? 2 : 1, first_day: '2026-12-01', last_day: '2026-12-31', send_time: '8:00 am' });
    }),
    http.post(`${API}/birthday-messages/search`, async ({ request }) => {
      const body = await request.json();
      // The tab's number asks for one, only to count them.
      if (body.per_page === 1) return reply(1, [], { last_page: 1, total: waiting });
      seen.emails.push(body);
      return reply(body.page, emails, { last_page: 1 });
    }),
    http.get(`${API}/people/:person/birthday-message`, () =>
      HttpResponse.json({ data: message, meta: { next_birthday: '2026-12-17', send_time: '8:00 am', greeting_on: greetingOn } }),
    ),
    http.delete(`${API}/people/:person/birthday-message`, ({ params }) => {
      seen.deleted.push(params.person);
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API}/units`, () => HttpResponse.json(paginated([aUnit({ id: UNIT, name: 'Choir' })]))),
    http.get(`${API}/assignees`, () => HttpResponse.json(paginated([{ id: '01JACCOUNT0000000000000000', name: 'Grace Bello' }]))),
  );
  return seen;
}

const open = (route = '/dashboard/birthdays', me = aMe('admin')) => renderWithApp({ route, session: aSession(), me });
const rowOf = (name) => screen.getByRole('link', { name }).closest('tr');
const lastAsked = (seen) => seen.asked.at(-1);
const months = (seen) => seen.asked.map((body) => body.month);
const choose = async (user, label, option) => {
  await user.click(screen.getByRole('button', { name: new RegExp(`${label}$`) }));
  await user.click(await screen.findByRole('option', { name: option }));
};
const cells = (name) => within(rowOf(name)).getAllByRole('cell').map((cell) => cell.textContent);

describe('BirthdaysPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  test('lists this month’s birthdays by day, each with the email it gets or why none goes', async () => {
    const seen = serve();
    open();

    expect(await screen.findByRole('link', { name: 'Bola Ade' }, FIRST)).toHaveAttribute('href', `/dashboard/members/${BOLA}`);
    expect(seen.asked).toEqual([{ month: '2026-12', filter: {}, page: 1 }]);
    expect(screen.getByRole('heading', { level: 2, name: 'December 2026' })).toBeInTheDocument();
    expect(screen.getByText('Birthday emails go at 8:00 am on the day.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ngozi Eze' })).toHaveAttribute('href', '/dashboard/first-timers/01JPERSONNGOZI000000000000');
    expect(cells('Ngozi Eze').slice(0, 4)).toEqual(['Wed 2 Dec', 'Ngozi Eze', 'Nobody', 'None: no email address']);
    expect(cells('Bola Ade').slice(0, 4)).toEqual(['Mon 7 Dec', 'Bola Ade', 'Nobody', 'General']);
    expect(cells('Tobi Ade').slice(0, 3)).toEqual(['Thu 17 DecToday', 'Tobi Ade', 'Grace Bello']);
    expect(cells('Kemi Eze').slice(0, 4)).toEqual(['Fri 25 Dec', 'Kemi Eze', 'Nobody', 'None: follow-up stopped']);
  });

  test('moves month by month, and opens on the month in its address', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Next month' }, FIRST));
    expect(await screen.findByRole('heading', { level: 2, name: 'January 2027' })).toBeInTheDocument();
    expect(await screen.findByText('No birthdays in January 2027')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'This month' }));
    expect(await screen.findByRole('link', { name: 'Bola Ade' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'This month' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'November 2026' })).toBeInTheDocument();
    expect(months(seen)).toEqual(['2026-12', '2027-01', '2026-11']);
  });

  test('a month in the address is the one shown', async () => {
    const seen = serve();
    open('/dashboard/birthdays?month=2027-03');
    expect(await screen.findByRole('heading', { level: 2, name: 'March 2027' }, FIRST)).toBeInTheDocument();
    await waitFor(() => expect(months(seen)).toEqual(['2027-03']));
  });

  test('a month it can’t read in the address is this month', async () => {
    const seen = serve();
    open('/dashboard/birthdays?month=2027-13');
    expect(await screen.findByRole('heading', { level: 2, name: 'December 2026' }, FIRST)).toBeInTheDocument();
    await waitFor(() => expect(months(seen)).toEqual(['2026-12']));
  });

  test('a row offers writing a personal email only when one could go, and changing one that is waiting', async () => {
    serve();
    const { user } = open();

    await user.click(within(await screen.findByRole('row', { name: /Bola Ade/ }, FIRST)).getByRole('button', { name: 'Actions for Bola Ade' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Write a personal email']);
    await user.keyboard('{Escape}');

    await user.click(within(rowOf('Tobi Ade')).getByRole('button', { name: 'Actions for Tobi Ade' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['View the personal email', 'Change the personal email', 'Use the general email']);
    await user.keyboard('{Escape}');

    // Nothing can go to someone without an address, or whose follow-up stopped.
    expect(within(rowOf('Ngozi Eze')).queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
    expect(within(rowOf('Kemi Eze')).queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
  });

  test('writing one opens the person’s birthday email, which leads back to the list as it was', async () => {
    serve();
    server.use(
      http.get(`${API}/people/${BOLA}`, () => HttpResponse.json({ data: aPerson({ id: BOLA, name: 'Bola Ade', membership: 'member', email: 'bola@example.com', birthday: { day: 7, month: 12, year: null } }) })),
      http.get(`${API}/people/${BOLA}/birthday-message`, () => HttpResponse.json({ data: null, meta: { next_birthday: '2027-12-07', send_time: '8:00 am', greeting_on: true } })),
      http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([]))),
    );
    const { user } = open('/dashboard/birthdays?membership=member');

    await user.click(within(await screen.findByRole('row', { name: /Bola Ade/ }, FIRST)).getByRole('button', { name: 'Actions for Bola Ade' }));
    await user.click(screen.getByRole('menuitem', { name: 'Write a personal email' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Personal birthday email' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Birthdays' })).toHaveAttribute('href', '/dashboard/birthdays?membership=member');
  });

  test('using the general email again asks first, then takes the personal one back', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await screen.findByRole('row', { name: /Tobi Ade/ }, FIRST)).getByRole('button', { name: 'Actions for Tobi Ade' }));
    await user.click(screen.getByRole('menuitem', { name: 'Use the general email' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Use the general email for Tobi?' });
    expect(dialog).toHaveTextContent('Their personal email is deleted, and the general birthday greeting goes instead.');
    expect(seen.deleted).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'Use the general email' }));

    expect(await screen.findByText('Tobi gets the general email.')).toBeInTheDocument();
    expect(seen.deleted).toEqual([TOBI]);
    await waitFor(() => expect(months(seen)).toEqual(['2026-12', '2026-12']));
  });

  test('says when the general greeting is off: only personal emails go', async () => {
    serve({ greetingOn: false, rows: [aBirthday({ person: { id: BOLA, name: 'Bola Ade', membership: 'member' }, email: null, why: 'greeting_off' })] });
    const { user } = open();

    const alert = (await screen.findByText('The general birthday greeting is off, so only personal emails go.', {}, FIRST)).closest('[role="status"]');
    expect(within(alert).getByRole('link', { name: 'Notification settings' })).toHaveAttribute('href', '/dashboard/settings/notifications');
    expect(cells('Bola Ade')[3]).toBe('None: the general greeting is off');
    // A personal one would still go.
    await user.click(within(rowOf('Bola Ade')).getByRole('button', { name: 'Actions for Bola Ade' }));
    expect(screen.getByRole('menuitem', { name: 'Write a personal email' })).toBeInTheDocument();
  });

  test('the greeting being off is a blue strip (design A)', async () => {
    serve({ greetingOn: false, rows: [] });
    open();

    const strip = (await screen.findByText('The general birthday greeting is off, so only personal emails go.', {}, FIRST)).closest('[role="status"]');
    expect(strip).toHaveClass('border-l-4', 'border-l-info-solid');
    expect(strip).toHaveTextContent('Turn it on in Notification settings.');
  });

  test('a Follow-up member is told the general greeting is off, without the settings link', async () => {
    serve({ greetingOn: false, rows: [] });
    open('/dashboard/birthdays', aMe('worker'));

    const alert = (await screen.findByText('The general birthday greeting is off, so only personal emails go.', {}, FIRST)).closest('[role="status"]');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
  });

  test('while it loads, the month and the table have their places', async () => {
    serve({ answer: () => new Promise(() => {}) });
    open();

    expect(await screen.findByRole('heading', { level: 2, name: 'December 2026' }, FIRST)).toBeInTheDocument();
    const skeleton = screen.getByTestId('table-skeleton');
    expect(within(skeleton).getAllByRole('columnheader', { hidden: true }).map((header) => header.textContent)).toEqual(['Day', 'Person', 'Followed up by', 'Birthday email', 'Actions']);
    expect(document.querySelector('[data-send-time-skeleton]')).not.toBeNull();
  });

  test('says when it couldn’t load, with a way to try again', async () => {
    serve({ answer: () => HttpResponse.json({ message: 'Server error.' }, { status: 500 }) });
    open();

    expect(await screen.findByRole('button', { name: 'Try again' }, { timeout: 15_000 })).toBeInTheDocument();
  });

  test('every filter is sent and stays in the address; the search only goes in the body', async () => {
    const seen = serve();
    const { user, router } = open();
    await screen.findByRole('link', { name: 'Bola Ade' }, FIRST);

    await choose(user, 'People', 'Members');
    await choose(user, 'Unit', 'Choir');
    await choose(user, 'Followed up by', 'Nobody');
    await choose(user, 'Birthday email', 'Personal, waiting');
    await waitFor(() =>
      expect(lastAsked(seen)).toEqual({
        month: '2026-12',
        filter: { membership: 'member', unit: UNIT, assigned_to: 'none', email: 'personal_waiting' },
        page: 1,
      }),
    );
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({
      membership: 'member',
      unit: UNIT,
      assigned_to: 'none',
      email: 'personal_waiting',
    });

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(lastAsked(seen).page).toBe(2));
    // A search starts again from page 1.
    await user.type(screen.getByRole('searchbox', { name: 'Search birthdays' }), 'Tobi{Enter}');
    await waitFor(() => expect(lastAsked(seen)).toMatchObject({ search: 'Tobi', page: 1 }));
    expect(router.state.location.search).not.toContain('Tobi');
  });

  test('today or the days ahead take the month’s place, and its arrows with it', async () => {
    const seen = serve();
    const { user } = open();
    await screen.findByRole('link', { name: 'Bola Ade' }, FIRST);

    await choose(user, 'Days', 'Next 7 days');
    expect(await screen.findByRole('heading', { level: 2, name: 'Next 7 days' })).toBeInTheDocument();
    expect(await screen.findByRole('table', { name: 'Birthdays in the next 7 days' })).toBeInTheDocument();
    expect(lastAsked(seen)).toEqual({ when: 'next_7_days', filter: {}, page: 1 });
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();

    await choose(user, 'Days', 'A month');
    expect(await screen.findByRole('button', { name: 'Next month' })).toBeInTheDocument();
  });

  test('filters that match no one say so, and ones the page doesn’t know are left out', async () => {
    const seen = serve({ rows: [] });
    open('/dashboard/birthdays?membership=member&when=yesterday&email=nonsense');

    expect(await screen.findByText('No one matches', {}, FIRST)).toBeInTheDocument();
    expect(seen.asked).toEqual([{ month: '2026-12', filter: { membership: 'member' }, page: 1 }]);
  });

  test('someone who isn’t a leader narrows to their own with a switch', async () => {
    const seen = serve();
    const { user } = open('/dashboard/birthdays', aMe('worker'));

    await user.click(await screen.findByRole('switch', { name: 'Followed up by me' }, FIRST));
    await waitFor(() => expect(lastAsked(seen).filter).toEqual({ assigned_to: 'me' }));
  });

  test('a personal email shows on its row: how it stands, its subject for them, and who wrote it when', async () => {
    serve({
      rows: [
        ROWS[2],
        aBirthday({ person: { id: BOLA, name: 'Bola Ade', membership: 'member' }, email: null, why: 'no_email', personal: aPersonalEmail({ written_by: null }) }),
        aBirthday({ person: { id: '01JPERSONSADE0000000000000', name: 'Sade Eze', membership: 'member' }, email: 'personal', personal: aPersonalEmail({ state: 'sent', sent_at: '2026-12-10T07:00:00Z' }) }),
        aBirthday({ person: { id: '01JPERSONFEMI0000000000000', name: 'Femi Eze', membership: 'member' }, email: null, why: 'not_sent', personal: aPersonalEmail({ state: 'not_sent' }) }),
      ],
    });
    open();

    await screen.findByRole('link', { name: 'Tobi Ade' }, FIRST);
    expect(cells('Tobi Ade')[3]).toBe('PersonalWaitingHappy birthday, Tobi!Written by Tunde Adebayo, 15 Dec 2026View');
    // Written, but it can't go as things are.
    expect(cells('Bola Ade')[3]).toBe('PersonalWaitingHappy birthday, Bola!Written, 15 Dec 2026None: no email addressView');
    expect(cells('Sade Eze')[3]).toBe('PersonalSentHappy birthday, Sade!Sent 10 Dec 2026, written by Tunde AdebayoView');
    expect(cells('Femi Eze')[3]).toBe('PersonalNot sentHappy birthday, Femi!Written by Tunde Adebayo, 15 Dec 2026View');
  });

  test('one written once this birthday had passed shows on its row, to view, change or take back (ADR 0061)', async () => {
    const next = (date) => ({ ...aPersonalEmail(), date });
    const seen = serve({
      waiting: 3,
      rows: [
        aBirthday({ person: { id: TOBI, name: 'Tobi Ade', membership: 'member' }, date: '2026-12-16', next_personal: next('2027-12-16') }),
        aBirthday({ person: { id: BOLA, name: 'Bola Ade', membership: 'member' }, date: '2026-12-15', email: null, why: 'greeting_off', next_personal: next('2027-12-15') }),
      ],
    });
    const { user } = open();

    await screen.findByRole('link', { name: 'Tobi Ade' }, FIRST);
    expect(cells('Tobi Ade')[3]).toBe('PersonalWaitingHappy birthday, Tobi!For their next birthday, 16 Dec 2027Written by Tunde Adebayo, 15 Dec 2026This birthday: generalView');
    expect(cells('Bola Ade')[3]).toContain('This birthday: none, the general greeting is off');
    // How many wait, whatever the month, on the tab where they all are.
    expect(await screen.findByRole('tab', { name: 'Personal emails, 3 waiting' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions for Tobi Ade' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'View the personal email',
      'Change the personal email',
      'Use the general email',
    ]);
    await user.click(screen.getByRole('menuitem', { name: 'Use the general email' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Use the general email' }));
    await waitFor(() => expect(seen.deleted).toEqual([TOBI]));
  });

  test('View shows the email filled in for them and when it goes, and leads to changing it', async () => {
    serve();
    const { user } = open('/dashboard/birthdays?month=2026-12');

    await user.click(await screen.findByRole('button', { name: 'View the email for Tobi Ade' }, FIRST));
    const dialog = await screen.findByRole('dialog', { name: 'Tobi Ade’s birthday email' });
    expect(await within(dialog).findByText('Goes on Thu 17 Dec 2026 at 8:00 am.')).toBeInTheDocument();
    expect(within(dialog).getByText('Happy birthday, Tobi!')).toBeInTheDocument();
    expect(await within(dialog).findByText('We thank God for you, Tobi.')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Change it' })).toHaveAttribute('href', `/dashboard/birthdays/${TOBI}`);
  });

  test('View keeps the email’s place while it loads, and a sent one has nothing to change', async () => {
    let answer = () => {};
    serve();
    server.use(http.get(`${API}/people/${TOBI}/birthday-message`, () => new Promise((resolve) => (answer = resolve))));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'View the email for Tobi Ade' }, FIRST));
    const dialog = await screen.findByRole('dialog', { name: 'Tobi Ade’s birthday email' });
    expect(dialog.querySelector('[data-preview-skeleton]')).not.toBeNull();
    answer(
      HttpResponse.json({
        data: aBirthdayMessage({ state: 'sent', sent_at: '2026-12-17T07:02:00Z' }),
        meta: { next_birthday: '2027-12-17', send_time: '8:00 am', greeting_on: true },
      }),
    );
    expect(await within(dialog).findByText(/^Sent .*17 Dec.*8:02 am\.$/)).toBeInTheDocument();
    expect(within(dialog).queryByRole('link', { name: 'Change it' })).not.toBeInTheDocument();
  });
});

describe('BirthdaysPage, Personal emails', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  const WAITING = [aBirthday({ person: { id: TOBI, name: 'Tobi Ade', membership: 'member' }, date: '2027-02-01', assigned_to: undefined, email: 'personal', personal: aPersonalEmail() })];

  test('lists those waiting whatever the year, and by how they stand', async () => {
    const seen = serve({ emails: WAITING });
    const { user, router } = open();

    await user.click(await screen.findByRole('tab', { name: 'Personal emails' }, FIRST));
    expect(await screen.findByRole('table', { name: 'Personal emails: waiting' })).toBeInTheDocument();
    expect(seen.emails).toEqual([{ filter: { state: 'waiting' }, page: 1 }]);
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Day', 'Person', 'Birthday email', 'Actions']);
    expect(cells('Tobi Ade').slice(0, 2)).toEqual(['Mon 1 Feb 2027', 'Tobi Ade']);

    await choose(user, 'Status', 'Not sent');
    await choose(user, 'People', 'First timers');
    await waitFor(() => expect(seen.emails.at(-1)).toEqual({ filter: { state: 'not_sent', membership: 'first_timer' }, page: 1 }));
    expect(router.state.location.search).toBe('?tab=personal&state=not_sent&membership=first_timer');
    await user.type(screen.getByRole('searchbox', { name: 'Search personal emails' }), 'Tobi{Enter}');
    await waitFor(() => expect(seen.emails.at(-1).search).toBe('Tobi'));
  });

  test('takes one that didn’t go away after a check', async () => {
    const seen = serve({ emails: [aBirthday({ person: { id: TOBI, name: 'Tobi Ade', membership: 'member' }, date: null, email: null, why: 'no_birthday', personal: aPersonalEmail({ state: 'not_sent' }) })] });
    const { user } = open('/dashboard/birthdays?tab=personal&state=not_sent');

    expect(await screen.findByRole('link', { name: 'Tobi Ade' }, FIRST)).toBeInTheDocument();
    expect(cells('Tobi Ade')[0]).toBe('No birthday');
    await user.click(screen.getByRole('button', { name: 'Actions for Tobi Ade' }));
    await user.click(screen.getByRole('menuitem', { name: 'Delete the personal email' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete Tobi’s personal email?' });
    expect(seen.deleted).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'Delete the personal email' }));

    expect(await screen.findByText('Tobi’s personal email deleted.')).toBeInTheDocument();
    expect(seen.deleted).toEqual([TOBI]);
    await waitFor(() => expect(seen.emails).toHaveLength(2));
  });

  test('says where they come from when there are none', async () => {
    serve();
    open('/dashboard/birthdays?tab=personal');
    expect(await screen.findByText('No personal emails waiting', {}, FIRST)).toBeInTheDocument();
  });

  test('while it loads, the table has its place', async () => {
    serve();
    server.use(http.post(`${API}/birthday-messages/search`, () => new Promise(() => {})));
    open('/dashboard/birthdays?tab=personal');
    const skeleton = await screen.findByTestId('table-skeleton', {}, FIRST);
    expect(within(skeleton).getAllByRole('columnheader', { hidden: true }).map((header) => header.textContent)).toEqual(['Day', 'Person', 'Birthday email', 'Actions']);
  });
});
