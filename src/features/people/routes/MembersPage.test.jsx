import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMeAs, aMemberRow, aUnit, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const KEMI = aMemberRow();
const SOLA = aMemberRow({
  id: '01JPERSONSOLA0000000000000',
  name: 'Sola Ade',
  first_name: 'Sola',
  last_name: 'Ade',
  gender: 'male',
  phone: null,
  email: null,
  birthday: null,
  glory_team: false,
  has_account: false,
  new_member: true,
  units: [],
  assigned_to: { id: 'U2', name: 'Ada Obi' },
  can: { email: false },
});

/** Serves the members search (and the pickers), recording each request's body. */
const serveMembers = (respond = () => HttpResponse.json(paginated([KEMI, SOLA]))) => {
  const queries = [];
  server.use(
    http.post(`${API}/members/search`, async ({ request }) => {
      queries.push(await request.json());
      return respond(queries.length);
    }),
    http.get(`${API}/people/assignees`, () => HttpResponse.json(paginated([{ id: 'U2', name: 'Ada Obi' }]))),
    http.get(`${API}/units`, () =>
      HttpResponse.json(
        paginated([
          aUnit({ id: '01JUNITCHOIR00000000000000', name: 'Choir' }),
          aUnit({ id: '01JUNITUSHER00000000000000', name: 'Ushering', kind: 'ushering' }),
        ]),
      ),
    ),
  );
  return queries;
};

const open = (role = 'admin', route = '/dashboard/members') =>
  renderWithApp({ route, session: aSession(), me: aMeAs(role) });

const rowOf = async (name) => {
  const table = await screen.findByRole('table', { name: 'Members' });
  return within(table).getByRole('link', { name }).closest('tr');
};

describe('MembersPage (phase O)', () => {
  test('lists members with their contact details, units, birthday and follow-up person', async () => {
    serveMembers();
    open();

    // The file's first render pays for loading the page's parts while every test file runs at once.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Members' }, { timeout: 10000 }),
    ).toBeInTheDocument();
    const kemi = await rowOf('Kemi Bello');
    expect(within(kemi).getByRole('link', { name: 'Kemi Bello' })).toHaveAttribute(
      'href',
      '/dashboard/members/01JPERSONKEMI0000000000000',
    );
    expect(kemi).toHaveTextContent('Glory Team');
    expect(kemi).toHaveTextContent('0803 111 2222');
    expect(kemi).toHaveTextContent('kemi@example.com');
    expect(kemi).toHaveTextContent('Choir');
    expect(kemi).toHaveTextContent('7 March');
    expect(kemi).toHaveTextContent('Nobody');

    const sola = await rowOf('Sola Ade');
    expect(sola).toHaveTextContent('New member');
    expect(sola).toHaveTextContent('Ada Obi');
    expect(sola).toHaveTextContent('Not in a unit');
  });

  test('shows a unit’s leaders as such', async () => {
    serveMembers(() =>
      HttpResponse.json(
        paginated([
          aMemberRow({
            units: [
              { id: 'UNIT1', name: 'Choir', position: 'leader' },
              { id: 'UNIT2', name: 'Media', position: 'member' },
            ],
          }),
        ]),
      ),
    );
    open();

    const kemi = await rowOf('Kemi Bello');
    expect(kemi).toHaveTextContent('Choir (leader)');
    expect(kemi).toHaveTextContent('Media');
    expect(kemi).not.toHaveTextContent('Media (member)');
  });

  test('asks for members in name order and open by default', async () => {
    const queries = serveMembers();
    open();

    await screen.findByRole('table', { name: 'Members' });
    expect(queries[0]).toMatchObject({ filter: { status: 'open' }, sort: 'name', page: 1 });
  });

  test('filters by the Glory Team, a unit, new members and status, and keeps them in the address', async () => {
    const queries = serveMembers();
    const { user, router } = open();
    await screen.findByRole('table', { name: 'Members' });
    const filters = screen.getByRole('search', { name: 'Find members' });

    await user.click(within(filters).getByRole('button', { name: /Glory Team/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Everyone',
      'In the Glory Team',
      'Not in the Glory Team',
    ]);
    await user.click(screen.getByRole('option', { name: 'Not in the Glory Team' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { glory_team: 'no' } }));

    await user.click(within(filters).getByRole('button', { name: /Unit/ }));
    await user.click(await screen.findByRole('option', { name: 'Choir' }));
    await waitFor(() =>
      expect(queries.at(-1)).toMatchObject({
        filter: { glory_team: 'no', unit: '01JUNITCHOIR00000000000000' },
      }),
    );

    await user.click(within(filters).getByRole('switch', { name: 'New members only' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { new: '1' } }));
    expect(router.state.location.search).toBe('?glory_team=no&unit=01JUNITCHOIR00000000000000&new_members=1');
  });

  test('an admin’s "New members only" filters the list without opening the invitation', async () => {
    const queries = serveMembers();
    const { user, router } = open('admin');

    await user.click(await screen.findByRole('switch', { name: 'New members only' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { new: '1' } }));
    expect(router.state.location.search).toBe('?new_members=1');
    expect(screen.queryByRole('dialog', { name: 'Invite someone to sign in' })).not.toBeInTheDocument();
  });

  test('+ New’s ?new=1 opens the invitation on the whole list, not new members only', async () => {
    const queries = serveMembers();
    open('admin', '/dashboard/members?new=1');

    expect(await screen.findByRole('dialog', { name: 'Invite someone to sign in' })).toBeInTheDocument();
    await waitFor(() => expect(queries.length).toBeGreaterThan(0));
    expect(queries[0].filter.new).toBeUndefined();
    expect(screen.getByRole('switch', { name: 'New members only', hidden: true })).not.toBeChecked();
  });

  test('opens with the address’s filters', async () => {
    const queries = serveMembers();
    open('admin', '/dashboard/members?glory_team=yes&status=stopped&sort=-member_since');

    await screen.findByRole('table', { name: 'Members' });
    expect(queries[0]).toMatchObject({
      filter: { glory_team: 'yes', status: 'stopped' },
      sort: '-member_since',
    });
    expect(screen.getByRole('button', { name: /^Follow-up stopped\s*Status/ })).toBeInTheDocument();
  });

  test('those who see accounts filter by sign-in and see each member’s', async () => {
    const queries = serveMembers(() =>
      HttpResponse.json(
        paginated([
          aMemberRow({ account: { id: 'U7', role: 'worker', status: 'invited', last_sign_in_at: null } }),
          SOLA,
        ]),
      ),
    );
    const { user } = open('leader');

    const kemi = await rowOf('Kemi Bello');
    expect(kemi).toHaveTextContent('Invited');
    expect(await rowOf('Sola Ade')).toHaveTextContent('Doesn’t sign in');
    const filters = screen.getByRole('search', { name: 'Find members' });
    await user.click(within(filters).getByRole('button', { name: /Sign-in/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Anyone',
      'Active',
      'Invited',
      'Deactivated',
      'Doesn’t sign in',
    ]);
    await user.click(screen.getByRole('option', { name: 'Doesn’t sign in' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { account: 'none' } }));
  });

  test('a member of the Follow-up unit sees no sign-in details, and narrows to their own', async () => {
    const queries = serveMembers();
    const { user } = open('worker');

    const table = await screen.findByRole('table', { name: 'Members' });
    // What they see: the members they follow up or added (PersonVisibility), not a unit's members.
    expect(screen.getByText('The members you follow up or added.')).toBeInTheDocument();
    expect(within(table).queryByRole('columnheader', { name: 'Sign-in' })).not.toBeInTheDocument();
    const filters = screen.getByRole('search', { name: 'Find members' });
    expect(within(filters).queryByRole('button', { name: /Sign-in/ })).not.toBeInTheDocument();
    await user.click(within(filters).getByRole('switch', { name: 'Followed up by me' }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ filter: { assigned_to: 'me' } }));
    expect(screen.queryByRole('link', { name: 'Add a member' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Invite to sign in' })).not.toBeInTheDocument();
  });

  test('a new search goes back to page 1, and stays out of the address bar', async () => {
    const queries = serveMembers(() =>
      HttpResponse.json(paginated([KEMI, SOLA], { last_page: 3, total: 50 })),
    );
    const { user, router } = open();
    await screen.findByRole('table', { name: 'Members' });

    await user.click(screen.getByRole('button', { name: /next page/i }));
    await waitFor(() => expect(queries.at(-1)).toMatchObject({ page: 2 }));
    await user.type(screen.getByRole('searchbox', { name: 'Search members' }), '0803 111 2222{Enter}');

    await waitFor(() => expect(queries.at(-1)).toMatchObject({ search: '0803 111 2222', page: 1 }));
    expect(router.state.location.search).toBe('');
  });

  test('ticks members, then emails them from the bar; those who can’t be emailed can’t be ticked', async () => {
    serveMembers();
    const { user, router } = open('worker');

    const table = await screen.findByRole('table', { name: 'Members' });
    expect(within(table).queryByRole('checkbox', { name: 'Select Sola Ade' })).not.toBeInTheDocument();
    await user.click(within(table).getByRole('checkbox', { name: 'Select Kemi Bello' }));
    const bar = screen.getByRole('region', { name: 'Selected people' });
    expect(within(bar).getByText('1 selected')).toBeInTheDocument();
    await user.click(within(bar).getByRole('button', { name: 'Send email' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/new'));
    expect(router.state.location.state).toEqual({
      recipients: [
        { id: KEMI.id, name: 'Kemi Bello', first_name: 'Kemi', has_email: true, has_account: true },
      ],
    });
  });

  /** Answers adding to a unit, recording each request's unit and people. */
  const serveAdding = (data) => {
    const seen = [];
    server.use(
      http.post(`${API}/units/:unit/members`, async ({ params, request }) => {
        seen.push([params.unit, (await request.json()).person_ids]);
        return HttpResponse.json({ data: { added: [], already_in: [], skipped: [], ...data } });
      }),
    );
    return seen;
  };
  const chooseUnit = async (user, dialog, name) => {
    await user.click(await within(dialog).findByRole('button', { name: /Unit$/ }));
    await user.click(await screen.findByRole('option', { name }));
  };

  test('an admin ticks anyone and adds them to a unit; it says who couldn’t join and why (ADR 0061)', async () => {
    serveMembers();
    const seen = serveAdding({
      added: [{ id: KEMI.id, name: 'Kemi Bello', signed_out: false }],
      skipped: [{ id: SOLA.id, name: 'Sola Ade', why: 'no_account' }],
    });
    const { user } = open();

    await screen.findByRole('table', { name: 'Members' });
    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    await user.click(screen.getByRole('button', { name: 'Add to a unit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add 2 members to a unit' });
    await user.click(await within(dialog).findByRole('button', { name: 'Add to the unit' }));
    expect(within(dialog).getByText('Choose a unit.')).toBeInTheDocument();
    expect(seen).toEqual([]);
    await chooseUnit(user, dialog, 'Ushering');
    await user.click(within(dialog).getByRole('button', { name: 'Add to the unit' }));

    const result = await screen.findByRole('dialog', { name: 'Kemi Bello joined Ushering' });
    expect(within(result).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Sola AdeThey don’t sign in yet. Invite them to sign in, then add them.',
      'Kemi Bello',
    ]);
    expect(seen).toEqual([['01JUNITUSHER00000000000000', [KEMI.id, SOLA.id]]]);
    await user.click(within(result).getByRole('button', { name: 'Done' }));
    expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
  });

  test('ticking only someone who can’t be emailed offers no email', async () => {
    serveMembers();
    const { user } = open();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Sola Ade' }));
    const bar = screen.getByRole('region', { name: 'Selected people' });
    expect(within(bar).getAllByRole('button').map((button) => button.textContent)).toEqual(['Clear', 'Add to a unit']);
  });

  test('an admin adds one member from their row, to a unit they aren’t in', async () => {
    serveMembers();
    const seen = serveAdding({ added: [{ id: KEMI.id, name: 'Kemi Bello', signed_out: false }] });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Actions for Kemi Bello' }));
    await user.click(screen.getByRole('menuitem', { name: 'Add to a unit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add Kemi Bello to a unit' });
    await user.click(await within(dialog).findByRole('button', { name: /Unit$/ }));
    // Not the Choir, which she's in.
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Ushering']);
    await user.click(screen.getByRole('option', { name: 'Ushering' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add to the unit' }));

    expect(await screen.findByText('Kemi Bello joined Ushering.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(seen).toEqual([['01JUNITUSHER00000000000000', [KEMI.id]]]);
  });

  test('an admin adds a member, uploads a list, or invites someone to sign in', async () => {
    serveMembers();
    const { user } = open();

    expect(await screen.findByRole('link', { name: 'Add a member' })).toHaveAttribute(
      'href',
      '/dashboard/members/new',
    );
    expect(screen.getByRole('link', { name: 'Upload members' })).toHaveAttribute(
      'href',
      '/dashboard/members/upload',
    );
    await user.click(screen.getByRole('button', { name: 'Invite to sign in' }));
    expect(await screen.findByRole('dialog', { name: 'Invite someone to sign in' })).toBeInTheDocument();
  });

  test('+ New’s "Invite to sign in" arrives with ?new=1 and opens the invitation', async () => {
    serveMembers();
    open('admin', '/dashboard/members?new=1');

    expect(await screen.findByRole('dialog', { name: 'Invite someone to sign in' })).toBeInTheDocument();
  });

  test('a row’s actions: open, email, and see the sign-in of someone who signs in', async () => {
    serveMembers(() =>
      HttpResponse.json(
        paginated([aMemberRow({ account: { id: 'U7', role: 'worker', status: 'active', last_sign_in_at: null } })]),
      ),
    );
    // The sign-in page is only arrived at here; its loading isn't this test's.
    server.use(http.get(`${API}/people/:id`, () => new HttpResponse(null, { status: 404 })));
    const { user, router } = open();

    await user.click(await screen.findByRole('button', { name: 'Actions for Kemi Bello' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Open',
      'Send email',
      'Add to a unit',
      'Sign-in details',
    ]);
    await user.click(screen.getByRole('menuitem', { name: 'Sign-in details' }));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/members/01JPERSONKEMI0000000000000/account'));
  });

  test('a row’s actions invite someone who doesn’t sign in, their details filled in', async () => {
    let invited;
    serveMembers(() => HttpResponse.json(paginated([aMemberRow({ ...SOLA, email: 'sola@example.com', can: { email: true } })])));
    server.use(
      http.post(`${API}/accounts`, async ({ request }) => {
        invited = await request.json();
        return HttpResponse.json({ data: { id: 'U9', email: 'sola@example.com' } }, { status: 201 });
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Actions for Sola Ade' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Invite to sign in' }));
    const dialog = await screen.findByRole('dialog', { name: 'Invite someone to sign in' });
    expect(within(dialog).getByLabelText('First name')).toHaveValue('Sola');
    expect(within(dialog).getByLabelText('Email')).toHaveValue('sola@example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Send invitation' }));

    await waitFor(() =>
      expect(invited).toMatchObject({ first_name: 'Sola', last_name: 'Ade', email: 'sola@example.com' }),
    );
  });

  test('an empty church says no members yet, with Add a member for admins', async () => {
    serveMembers(() => HttpResponse.json(paginated([])));
    open();

    expect(await screen.findByRole('heading', { name: 'No members yet' })).toBeInTheDocument();
  });

  test('a search with no matches says so', async () => {
    serveMembers((count) => HttpResponse.json(paginated(count === 1 ? [KEMI] : [])));
    const { user } = open();
    await screen.findByRole('table', { name: 'Members' });

    await user.type(screen.getByRole('searchbox', { name: 'Search members' }), 'Zainab{Enter}');
    expect(await screen.findByRole('heading', { name: 'No one matches' })).toBeInTheDocument();
  });

  test('an error offers to try again', async () => {
    serveMembers(() =>
      HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 }),
    );
    open();

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test("the loading skeleton has the rows' shape", async () => {
    serveMembers(() => new Promise(() => {}));
    open();

    const skeleton = await screen.findByTestId('table-skeleton');
    expect(
      within(skeleton)
        .getAllByRole('columnheader', { hidden: true })
        .map((header) => header.textContent),
    ).toEqual(['Select', 'Name', 'Phone', 'Email', 'Units', 'Birthday', 'Followed up by', 'Sign-in', 'Actions']);
    // Each name's face (phase R).
    expect(skeleton.querySelectorAll('tbody [data-skeleton-avatar]')).toHaveLength(6);
  });

  test('shows each member’s face, loaded only near the screen (phase R)', async () => {
    const face = 'http://localhost:8000/api/v1/person-photos/01kphoto000000000000000000-face.webp?expires=1&signature=s';
    serveMembers(() => HttpResponse.json(paginated([{ ...KEMI, face_url: face }, SOLA])));
    open();

    const kemi = await rowOf('Kemi Bello');
    expect(kemi.querySelector('img')).toHaveAttribute('src', face);
    expect(kemi.querySelector('img')).toHaveAttribute('loading', 'lazy');
    expect((await rowOf(SOLA.name)).querySelector('img')).toBeNull();
  });
});
