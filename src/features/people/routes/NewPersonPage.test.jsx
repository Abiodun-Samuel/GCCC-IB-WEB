import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aPerson, paginated } from '@/test/fixtures';

const ADMIN = aMe('admin', { account: { id: 'U1', name: 'Tunde Adebayo' } });
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ME = aMe('worker', { account: { id: 'U1', name: 'Tunde Adebayo' } });

/** Serves the pickers; records what the phone check and the save were sent. `match` is the one person with the phone. */
const serve = ({
  match = null,
  matches = match ? [match] : [],
  save = () => HttpResponse.json({ data: aPerson({ id: 'P9' }) }, { status: 201 }),
} = {}) => {
  const seen = { check: null, save: null };
  server.use(
    http.get(`${API}/people/assignees`, () =>
      HttpResponse.json(
        paginated([
          { id: 'U1', name: 'Tunde Adebayo' },
          { id: 'U2', name: 'Bisi Ade' },
        ]),
      ),
    ),
    http.post(`${API}/people/phone-check`, async ({ request }) => {
      seen.check = await request.json();
      return HttpResponse.json({ data: { matches } });
    }),
    http.post(`${API}/people`, async ({ request }) => {
      seen.save = await request.json();
      return save();
    }),
  );
  return seen;
};

const open = (me = ME, route = '/dashboard/first-timers/new') => renderWithApp({ route, session: aSession(), me });

/** Adding a member is under Members (phase O): admins only. */
const openMember = (me = ADMIN) => open(me, '/dashboard/members/new');

async function fillIn(user, { phone = '0803 123 4567', source = 'Evangelism' } = {}) {
  if (source) await user.click(await screen.findByRole('radio', { name: source }));
  await user.type(await screen.findByLabelText('First name'), 'Ada');
  await user.type(screen.getByLabelText('Last name'), 'Okafor');
  await user.type(screen.getByLabelText('Phone'), phone);
  await user.tab();
  await user.click(screen.getByRole('radio', { name: 'Female' }));
}

describe('NewPersonPage', () => {
  test('an admin adds a member with no phone: no "How they came in", nobody assigned (phase B)', async () => {
    const seen = serve({ save: () => HttpResponse.json({ data: aPerson({ id: 'P9', membership: 'member' }) }, { status: 201 }) });
    const { user, router } = openMember();

    expect(await screen.findByRole('heading', { level: 1, name: 'Add a member' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Members' })).toHaveAttribute('href', '/dashboard/members');
    expect(screen.queryByRole('radiogroup', { name: 'Who are they?' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'How they came in' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Where reached')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('First name'), 'Kemi');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add member' }));

    await waitFor(() => expect(seen.save).not.toBeNull());
    expect(seen.save).toMatchObject({ membership: 'member', first_name: 'Kemi', phone: null, assigned_to_user_id: null });
    // A member since today unless changed (round C2, spec 18.2).
    expect(seen.save.member_since).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(seen.save).not.toHaveProperty('source');
    expect(seen.save).not.toHaveProperty('reached_on');
    expect(seen.save).not.toHaveProperty('reached_place');
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/members/P9'));
    expect(await screen.findByText('Member added')).toBeInTheDocument();
  });

  test('only admins add members (phase B)', async () => {
    serve();
    openMember(ME);

    expect(await screen.findByRole('heading', { name: 'You don’t have access to this page' })).toBeInTheDocument();
  });

  test('under First timers, an admin adds a first timer: no question of who they are (phase O)', async () => {
    const seen = serve();
    const { user } = open(ADMIN);

    expect(await screen.findByRole('heading', { level: 1, name: 'Add a first timer' })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Who are they?' })).not.toBeInTheDocument();
    await fillIn(user);
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    await waitFor(() => expect(seen.save).toMatchObject({ membership: 'first_timer', source: 'evangelism' }));
  });

  test('a worker can only add first timers (phase B)', async () => {
    const seen = serve();
    const { user } = open();

    await fillIn(user);
    expect(screen.queryByRole('radiogroup', { name: 'Who are they?' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    await waitFor(() => expect(seen.save).toMatchObject({ membership: 'first_timer', source: 'evangelism' }));
  });

  test('an admin clears "Member since" for someone who has belonged for years (round C2, spec 18.2)', async () => {
    const seen = serve();
    const { user } = openMember();

    expect(await screen.findByRole('group', { name: 'Member since (optional)' })).toHaveAccessibleDescription(
      expect.stringContaining('A new member for 8 weeks from this date. Leave it empty for someone who has belonged for years.'),
    );
    await user.click(screen.getByRole('button', { name: 'Clear Member since' }));
    await user.type(screen.getByLabelText('First name'), 'Kemi');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add member' }));

    await waitFor(() => expect(seen.save).not.toBeNull());
    expect(seen.save).toMatchObject({ membership: 'member', member_since: null });
  });

  test('a shared member phone warns and goes ahead (phase B)', async () => {
    const seen = serve({
      matches: [{ membership: 'member', added_by: null, added_on: '2026-10-02', declined_on: null, person_id: 'P5' }],
    });
    const { user } = openMember();

    await user.type(await screen.findByLabelText('First name'), 'Kemi');
    await user.type(screen.getByLabelText('Phone'), '0803 123 4567');
    await user.tab();
    const notice = (await screen.findByText('Also used by someone in your church')).closest('[role="status"]');
    expect(notice).toHaveTextContent('A member since 2 Oct 2026.');
    expect(notice).toHaveTextContent('Members can share a phone, so you can still add them.');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add member' }));

    await waitFor(() => expect(seen.save).toMatchObject({ membership: 'member', phone: '+2348031234567' }));
  });

  test('sends E.164 numbers and the defaults; there is no team (ADR 0022)', async () => {
    const seen = serve();
    const { user } = open();

    await fillIn(user);
    expect(screen.queryByRole('button', { name: /Team/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    await waitFor(() => expect(seen.save).not.toBeNull());
    expect(seen.save).toMatchObject({
      first_name: 'Ada',
      last_name: 'Okafor',
      phone: '+2348031234567',
      whatsapp: null,
      gender: 'female',
      assigned_to_user_id: 'U1',
      consent: true,
    });
    expect(seen.save.reached_on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(seen.save).not.toHaveProperty('team_id');
    expect(seen.save).not.toHaveProperty('member_since');
  });

  test('adds someone with how they came in, the whole address and the email (2C items 1 and 8; phase A)', async () => {
    const seen = serve();
    const { user } = open();

    await fillIn(user);
    await user.type(screen.getByLabelText('Email'), 'Ada@Example.com');
    await user.type(screen.getByLabelText('Street address'), '12 Ring Road');
    await user.type(screen.getByLabelText('City or town'), 'Ibadan');
    await user.type(screen.getByLabelText('State'), 'Oyo');
    await user.type(screen.getByLabelText('Nearest landmark'), 'Opposite the mosque');
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    await waitFor(() => expect(seen.save).not.toBeNull());
    expect(seen.save).not.toHaveProperty('kind');
    expect(seen.save).toMatchObject({
      source: 'evangelism',
      email: 'ada@example.com',
      address: '12 Ring Road',
      city: 'Ibadan',
      state: 'Oyo',
      landmark: 'Opposite the mosque',
    });
  });

  test('sends their birthday as a day and a month, with no year (2F item 5)', async () => {
    const seen = serve();
    const { user } = open();

    await fillIn(user);
    expect(screen.getByRole('group', { name: 'Birthday (optional)' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Day/ }));
    await user.click(await screen.findByRole('option', { name: '7' }));
    await user.click(screen.getByRole('button', { name: /^Month/ }));
    await user.click(await screen.findByRole('option', { name: 'March' }));
    expect(screen.queryByRole('button', { name: /^Year/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    await waitFor(() => expect(seen.save).toMatchObject({ birth_day: 7, birth_month: 3 }));
  });

  test('asks how they came in: Evangelism, Outreach or Personal, never a kind (phase A)', async () => {
    const seen = serve();
    const { user } = open();

    const how = await screen.findByRole('radiogroup', { name: 'How they came in' });
    for (const name of ['Evangelism', 'Outreach', 'Personal']) {
      expect(within(how).getByRole('radio', { name })).not.toBeChecked();
    }
    expect(screen.queryByRole('radio', { name: 'First timer' })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Outreach contact' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Where you met them' })).toBeInTheDocument();

    await fillIn(user, { source: null });
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));
    expect(await screen.findByText('Say how they came in.')).toBeInTheDocument();
    expect(seen.save).toBeNull();

    await user.click(within(how).getByRole('radio', { name: 'Personal' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));
    await waitFor(() => expect(seen.save).toMatchObject({ source: 'personal' }));
  });

  test('goes back to First timers and fills the width (2C items 5 and 14)', async () => {
    serve();
    open();

    expect(await screen.findByRole('link', { name: 'Back to First timers' })).toHaveAttribute('href', '/dashboard/first-timers');
    expect(screen.getByRole('main').querySelector('[class*="max-w-3xl"]')).toBeNull();
  });

  test('needs the consent tick', async () => {
    const seen = serve();
    const { user } = open();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    expect(await screen.findByText('Confirm they agreed to be contacted.')).toBeInTheDocument();
    expect(seen.save).toBeNull();
  });

  test('warns with a link when the phone belongs to someone they can see', async () => {
    const seen = serve({
      match: { added_by: 'Bisi Ade', added_on: '2026-11-17', declined_on: null, person_id: 'P1' },
    });
    const { user } = open();

    await fillIn(user);

    const notice = await screen.findByText(/Already added by Bisi Ade on 17 Nov 2026/);
    expect(seen.check).toEqual({ phone: '+2348031234567' });
    expect(
      within(notice.closest('[role="status"]')).getByRole('link', { name: 'Open their page' }),
    ).toHaveAttribute('href', '/dashboard/first-timers/P1');
  });

  test('warns without a link when it belongs to someone they can’t see', async () => {
    serve({ match: { added_by: 'Bisi Ade', added_on: '2026-11-17', declined_on: null, person_id: null } });
    const { user } = open();

    await fillIn(user);

    const notice = await screen.findByText(/Already added by Bisi Ade on 17 Nov 2026/);
    expect(within(notice.closest('[role="status"]')).queryByRole('link')).not.toBeInTheDocument();
  });

  test('warns that the person declined follow-up (phase C)', async () => {
    serve({
      match: { added_by: 'Bisi Ade', added_on: '2026-11-17', declined_on: '2026-11-20', person_id: 'P1' },
    });
    const { user } = open();

    await fillIn(user);

    expect(await screen.findByText('This person declined follow-up on 20 Nov 2026.')).toBeInTheDocument();
  });

  test('shows the 409 message if saved anyway', async () => {
    serve({
      save: () =>
        HttpResponse.json(
          { message: 'Already added by Bisi Ade on 17 Nov 2026.', code: 'person_already_added' },
          { status: 409 },
        ),
    });
    const { user } = open();

    await fillIn(user);
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Already added by Bisi Ade on 17 Nov 2026.');
  });

  test('maps 422 errors to their fields', async () => {
    serve({
      save: () =>
        HttpResponse.json(
          {
            message: 'Check the form.',
            code: 'validation_failed',
            errors: { area: ['Use 80 characters or fewer.'] },
          },
          { status: 422 },
        ),
    });
    const { user } = open();

    await fillIn(user);
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    expect(await screen.findByText('Use 80 characters or fewer.')).toBeInTheDocument();
    expect(screen.getByLabelText('Area')).toHaveAttribute('aria-invalid', 'true');
  });

  test('goes to the new first timer’s page with "First timer added"', async () => {
    serve();
    const { router, user } = open();

    await fillIn(user);
    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Add first timer' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/first-timers/P9'));
    expect(await screen.findByText('First timer added')).toBeInTheDocument();
  });
});
