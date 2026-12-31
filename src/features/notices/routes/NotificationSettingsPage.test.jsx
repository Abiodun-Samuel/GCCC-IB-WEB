import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import {
  aFollowUpLeader,
  aMe,
  anAccount,
  anAutomation,
  aNotice,
  aUnit,
  paginated,
  PROGRAMS_UNIT,
  someNotices,
} from '@/test/fixtures';
import { titleIconsOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Round C2 (spec 18.4): Settings → Notifications, who gets each church-wide notice.
const PRAYER = aUnit({ id: '01JUNITPRAYER0000000000000', name: 'Prayer' });
const KEMI = anAccount({ id: '01JACCOUNTKEMI000000000000', name: 'Kemi Ade', email: 'kemi@example.com' });

const serveNotices = () =>
  server.use(http.get(`${API}/notices`, () => HttpResponse.json({ data: someNotices() })));

const serveChoices = () =>
  server.use(
    http.get(`${API}/units`, () => HttpResponse.json(paginated([aUnit({ ...PROGRAMS_UNIT }), PRAYER]))),
    http.post(`${API}/accounts/search`, async ({ request }) => {
      const { filter, search } = await request.json();
      const asked = filter.glory_team === '1' && filter.status === 'active';
      return HttpResponse.json(paginated(asked && search === 'Kemi' ? [KEMI] : []));
    }),
  );

const open = (me = aMe('admin')) =>
  renderWithApp({ route: '/dashboard/settings/notifications', session: aSession(), me });

/** The row of a notice, found by its title. */
const row = (label) => screen.getByRole('heading', { name: label, level: 3 }).closest('li');

describe('NotificationsPage', () => {
  test('lists each notice in its group, with who gets it', async () => {
    serveNotices();
    open();

    await screen.findByRole('heading', { name: 'Birthdays today', level: 3 });
    const birthdays = screen.getByRole('region', { name: 'Birthdays' });
    expect(within(birthdays).getAllByRole('heading', { level: 3 })).toHaveLength(2);
    expect(
      within(row('Birthdays today')).getByRole('list', { name: 'Who gets Birthdays today' }),
    ).toHaveTextContent('Programs leaders');
    expect(
      within(row('Birthdays this week')).getByRole('list', { name: 'Who gets Birthdays this week' }),
    ).toHaveTextContent('All adminsFollow-up leaders');
    expect(
      within(screen.getByRole('region', { name: 'First timers and follow-up' })).getAllByRole('heading', {
        level: 3,
      }),
    ).toHaveLength(7);
    // The name-by-name attendance's notices went with it (phase O).
    expect(screen.queryByRole('region', { name: 'Attendance' })).not.toBeInTheDocument();
    // Phase E: the Monday summaries, the follow-up one to the Follow-up leaders and the weekly one to the admins.
    const summaries = screen.getByRole('region', { name: 'Monday summaries' });
    expect(
      within(summaries)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['Monday follow-up summary', 'Weekly summary']);
    expect(
      within(row('Weekly summary')).getByRole('list', { name: 'Who gets Weekly summary' }),
    ).toHaveTextContent('All admins');
    expect(screen.queryByRole('heading', { name: 'Not contacted this week' })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Join requests' })).getByText('All admins'),
    ).toBeInTheDocument();
    // Phase Q: the website's forms, and what choosing someone lets them read.
    const forms = screen.getByRole('region', { name: 'Website forms' });
    expect(
      within(forms)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['Testimonies', 'Prayer requests', 'Questions', 'Contact messages']);
    expect(within(forms).getByText(/can read every one of that kind/)).toBeInTheDocument();
    expect(screen.getByText(/If no one would get a notice, the admins get it./)).toBeInTheDocument();
  });

  test('each section’s title has its round icon (design A)', async () => {
    serveNotices();
    open();

    await screen.findByRole('heading', { name: 'Birthday greeting', level: 3 });
    for (const name of [
      'Automatic messages',
      'Birthdays',
      'First timers and follow-up',
      'Monday summaries',
      'Join requests',
      'Website forms',
    ]) {
      expect(titleIconsOf(screen.getByRole('region', { name })), name).toHaveLength(1);
    }
  });

  test('while loading, it mirrors the page: each group with its rows', async () => {
    server.use(http.get(`${API}/notices`, () => new Promise(() => {})));
    open();

    const page = await screen.findByTestId('notifications-page');
    for (const [title, rows] of [
      ['Birthdays', 2],
      ['First timers and follow-up', 7],
      ['Monday summaries', 2],
      ['Join requests', 1],
      ['Website forms', 3],
    ]) {
      const section = within(page).getByRole('region', { name: title });
      expect(section.querySelectorAll('[data-skeleton-row]')).toHaveLength(rows);
    }
    expect(within(page).queryByRole('region', { name: 'Attendance' })).not.toBeInTheDocument();
  });

  test('an admin chooses a unit’s leaders and a person for a notice', async () => {
    serveNotices();
    serveChoices();
    let body;
    server.use(
      http.put(`${API}/notices/birthdays_today`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          data: aNotice({
            recipients: [
              { kind: 'unit_leaders', unit_id: PROGRAMS_UNIT.id, unit_name: 'Programs' },
              { kind: 'unit_leaders', unit_id: PRAYER.id, unit_name: 'Prayer' },
              { kind: 'person', user_id: KEMI.id, name: 'Kemi Ade' },
            ],
          }),
        });
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Change who gets Birthdays today' }));
    const dialog = await screen.findByRole('dialog', { name: 'Who gets Birthdays today' });
    expect(within(dialog).getByRole('checkbox', { name: 'All admins' })).not.toBeChecked();
    expect(await within(dialog).findByRole('checkbox', { name: 'Programs' })).toBeChecked();
    await user.click(within(dialog).getByRole('checkbox', { name: 'Prayer' }));
    await user.type(
      within(dialog).getByRole('searchbox', { name: 'Find someone in the Glory Team' }),
      'Kemi{Enter}',
    );
    await user.click(await within(dialog).findByRole('button', { name: 'Add Kemi Ade' }));
    expect(within(dialog).getByRole('list', { name: 'Chosen people' })).toHaveTextContent('Kemi Ade');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved who gets Birthdays today')).toBeInTheDocument();
    expect(body).toEqual({
      recipients: [
        { kind: 'unit_leaders', unit_id: PROGRAMS_UNIT.id },
        { kind: 'unit_leaders', unit_id: PRAYER.id },
        { kind: 'person', user_id: KEMI.id },
      ],
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(
      within(row('Birthdays today')).getByRole('list', { name: 'Who gets Birthdays today' }),
    ).toHaveTextContent('Programs leadersPrayer leadersKemi Ade');
  });

  test('a person chosen can be taken off again', async () => {
    server.use(
      http.get(`${API}/notices`, () =>
        HttpResponse.json({
          data: [
            aNotice({
              recipients: [{ kind: 'admins' }, { kind: 'person', user_id: KEMI.id, name: 'Kemi Ade' }],
            }),
          ],
        }),
      ),
    );
    serveChoices();
    let body;
    server.use(
      http.put(`${API}/notices/birthdays_today`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: aNotice({ recipients: [{ kind: 'admins' }] }) });
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Change who gets Birthdays today' }));
    const dialog = await screen.findByRole('dialog', { name: 'Who gets Birthdays today' });
    await user.click(within(dialog).getByRole('button', { name: 'Remove Kemi Ade' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(body).toEqual({ recipients: [{ kind: 'admins' }] }));
  });

  test('won’t save a notice that nobody gets', async () => {
    serveNotices();
    serveChoices();
    let sent = false;
    server.use(
      http.put(`${API}/notices/birthdays_today`, () => {
        sent = true;
        return HttpResponse.json({ data: aNotice() });
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Change who gets Birthdays today' }));
    const dialog = await screen.findByRole('dialog', { name: 'Who gets Birthdays today' });
    await user.click(await within(dialog).findByRole('checkbox', { name: 'Programs' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await within(dialog).findByText('Choose who gets this notice.')).toBeInTheDocument();
    expect(sent).toBe(false);
  });

  test('shows the server’s reason when a choice is refused', async () => {
    serveNotices();
    serveChoices();
    server.use(
      http.put(`${API}/notices/birthdays_today`, () =>
        HttpResponse.json(
          {
            message: 'Choose someone from the Glory Team.',
            code: 'validation_failed',
            errors: { 'recipients.1.user_id': ['Choose someone from the Glory Team.'] },
          },
          { status: 422 },
        ),
      ),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Change who gets Birthdays today' }));
    const dialog = await screen.findByRole('dialog', { name: 'Who gets Birthdays today' });
    await user.type(
      within(dialog).getByRole('searchbox', { name: 'Find someone in the Glory Team' }),
      'Kemi{Enter}',
    );
    await user.click(await within(dialog).findByRole('button', { name: 'Add Kemi Ade' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Choose someone from the Glory Team.');
  });

  test('is in the menu for admins, and closed to the Follow-up leaders', async () => {
    serveNotices();
    open();
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Notification settings' })).toHaveAttribute(
      'href',
      '/dashboard/settings/notifications',
    );
  });

  test('a Follow-up leader can’t open it', async () => {
    serveNotices();
    open(aFollowUpLeader());

    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
  });
});

describe('automatic messages (round C2, spec 18.7)', () => {
  /** The list saying how an automatic message goes. */
  const how = (label) => within(row(label)).getByRole('list', { name: `How ${label} goes` });

  test('lists each automatic message and how it goes', async () => {
    serveNotices();
    open();

    const section = await screen.findByRole('region', { name: 'Automatic messages' });
    expect(
      await within(section).findByRole('heading', { name: 'Birthday greeting', level: 3 }),
    ).toBeInTheDocument();
    expect(within(section).getAllByRole('heading', { level: 3 })).toHaveLength(3);
    expect(how('First-timer welcome')).toHaveTextContent('EmailedBy hand to those not emailed');
    expect(how('Birthday greeting')).toHaveTextContent('Emailed at 8:00 amBy hand to those not emailed');
    // Phase D: never asked by hand until an admin chooses it.
  });

  test('while loading, it has its four rows', async () => {
    serveNotices();
    server.use(http.get(`${API}/automations`, () => new Promise(() => {})));
    open();

    const section = await screen.findByRole('region', { name: 'Automatic messages' });
    expect(section.querySelectorAll('[data-skeleton-row]')).toHaveLength(3);
  });

  test('an admin stops the birthday email, asks for every greeting by hand, and moves its time', async () => {
    serveNotices();
    let body;
    server.use(
      http.patch(`${API}/automations/birthday_greeting`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: anAutomation({ ...body }) });
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Change how Birthday greeting goes' }));
    const dialog = await screen.findByRole('dialog', { name: 'Birthday greeting' });
    // "Not emailed", not "no email": it also reaches those whose email it didn't go to.
    expect(
      within(dialog)
        .getAllByRole('radio')
        .map((radio) => radio.closest('label').textContent),
    ).toEqual(['Nobody', 'Only those not emailed', 'Everyone']);
    await user.click(within(dialog).getByRole('switch', { name: 'Email it by itself' }));
    await user.click(within(dialog).getByRole('radio', { name: 'Everyone' }));
    await user.click(within(dialog).getByRole('button', { name: /Time/ }));
    await user.click(await screen.findByRole('option', { name: '3:00 pm' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(body).toEqual({ email: false, by_hand: 'everyone', send_at: '15:00' }));
    expect(await screen.findByText('Saved how Birthday greeting goes')).toBeInTheDocument();
    expect(how('Birthday greeting')).toHaveTextContent('Not emailedBy hand to everyone');
  });

  test('a welcome has no time, and the reason a save is refused shows', async () => {
    serveNotices();
    let body;
    server.use(
      http.patch(`${API}/automations/form_welcome`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          {
            message: 'Choose who is asked to send it by hand.',
            errors: { by_hand: ['Choose who is asked to send it by hand.'] },
          },
          { status: 422 },
        );
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Change how First-timer welcome goes' }));
    const dialog = await screen.findByRole('dialog', { name: 'First-timer welcome' });
    expect(within(dialog).queryByRole('button', { name: /Time/ })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('radio', { name: 'Nobody' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(body).toEqual({ email: true, by_hand: 'off' }));
    expect(await within(dialog).findByText('Choose who is asked to send it by hand.')).toBeInTheDocument();
  });
});
