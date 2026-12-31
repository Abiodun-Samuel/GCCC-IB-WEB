import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anAccount, anUsher, aUnit, aUnitMember, FOLLOW_UP_UNIT, paginated } from '@/test/fixtures';
import { pageColumnOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const MEDIA = aUnit({ id: 'U2', name: 'Media', members_count: 2, leaders: [{ id: 'A1', name: 'Ada Obi', position: 'leader' }] });
const ADA = aUnitMember({ id: 'A1', name: 'Ada Obi', email: 'ada@example.com', position: 'leader' });
const TOBI = aUnitMember({ id: 'T1', name: 'Tobi Ola', email: 'tobi@example.com', position: 'member' });
const COLUMNS = ['Person', 'Place', 'Actions'];

/** Serves one unit, its members and the people who could join it; records the changes. */
function serve({ unit = MEDIA, members = [ADA, TOBI], candidates = [] } = {}) {
  const seen = { candidateQueries: [], put: null, removed: null };
  server.use(
    http.get(`${API}/units/${unit.id}`, () => HttpResponse.json({ data: unit })),
    http.get(`${API}/units/${unit.id}/members`, () => HttpResponse.json(paginated(members))),
    http.get(`${API}/units/${unit.id}/candidates`, ({ request }) => {
      seen.candidateQueries.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json(paginated(candidates));
    }),
    http.put(`${API}/units/${unit.id}/members/:user`, async ({ params, request }) => {
      seen.put = { user: params.user, body: await request.json() };
      return HttpResponse.json({ data: aUnitMember({ id: params.user, position: seen.put.body.position }) });
    }),
    http.delete(`${API}/units/${unit.id}/members/:user`, async ({ params, request }) => {
      seen.removed = { user: params.user, body: await request.json().catch(() => null) };
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API}/accounts`, () =>
      HttpResponse.json(
        paginated([
          anAccount({ id: 'T1', name: 'Tobi Ola' }),
          anAccount({ id: 'K1', name: 'Kemi Ade' }),
          anAccount({ id: 'X1', name: 'Uche Usher', in_follow_up: false }),
        ]),
      ),
    ),
  );
  return seen;
}

const open = (unit = MEDIA, me = aMe('admin')) => renderWithApp({ route: `/dashboard/units/${unit.id}`, session: aSession(), me });
const rowOf = async (name) => {
  const table = await screen.findByRole('table', { name: 'Members' });
  return within(table).getAllByRole('row').find((row) => row.textContent.includes(name));
};
/** A banner's facts, term to value. */
const factsOf = (region) =>
  Object.fromEntries([...region.querySelectorAll('dt')].map((term) => [term.textContent, term.nextElementSibling.textContent]));
const aMediaLeader = () =>
  anUsher({ account: { units: [{ id: 'U2', name: 'Media', kind: null, position: 'leader' }] }, access: { led_unit_ids: ['U2'] } });

describe('UnitPage for the admin (ADR 0022)', () => {
  test('shows the unit and its members with their places', async () => {
    serve();
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Media' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Units' })).toHaveAttribute('href', '/dashboard/units');
    const table = await screen.findByRole('table', { name: 'Members' });
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(COLUMNS);
    expect(await rowOf('Ada Obi')).toHaveTextContent('Leader');
    expect(await rowOf('Tobi Ola')).toHaveTextContent('Member');
    // Phase O: attendance is counted, not marked name by name, so no one's is shown.
    expect(within(table).queryByText(/at a service|Absent/)).not.toBeInTheDocument();
  });

  test('the unit’s banner: its name, its line, Add a member, and who leads it', async () => {
    const media = {
      ...MEDIA,
      members_count: 12,
      leaders: [
        { id: 'C1', name: 'Chidi Leader', position: 'leader' },
        { id: 'W1', name: 'Wale Worker', position: 'assistant' },
      ],
    };
    serve({ unit: media });
    open(media);

    const banner = await screen.findByRole('region', { name: 'Media' });
    expect(within(banner).getByRole('heading', { level: 1, name: 'Media' })).toBeInTheDocument();
    expect(banner.querySelector('h1').nextElementSibling).toHaveTextContent(/^Unit$/);
    expect(within(banner).getByRole('button', { name: 'Add a member' })).toBeInTheDocument();
    expect(factsOf(banner)).toEqual({ Leaders: 'Chidi Leader', 'Assistant leaders': 'Wale Worker', Members: '12' });
    expect(within(banner).queryByText(/^You:/)).not.toBeInTheDocument();
  });

  test('the banner and the members under it are spaced apart, as on a person’s page', async () => {
    serve({ unit: MEDIA });
    open(MEDIA);

    const banner = await screen.findByRole('region', { name: 'Media' });
    expect(pageColumnOf(banner)).toHaveClass('flex', 'flex-col', 'gap-6');
  });

  test('the Follow-up and Ushering units say which they are under their names', async () => {
    for (const [kind, words] of [['follow_up', 'Follow-up unit'], ['ushering', 'Ushering unit']]) {
      const unit = { ...MEDIA, kind };
      serve({ unit });
      const { unmount } = open(unit);
      const banner = await screen.findByRole('region', { name: 'Media' });
      expect(banner.querySelector('h1').nextElementSibling).toHaveTextContent(words);
      unmount();
    }
  });

  test('nobody in a place reads “None yet”', async () => {
    const empty = { ...MEDIA, leaders: [] };
    serve({ unit: empty });
    open(empty);

    const banner = await screen.findByRole('region', { name: 'Media' });
    expect(factsOf(banner)).toMatchObject({ Leaders: 'None yet', 'Assistant leaders': 'None yet' });
  });

  test('adds a member with a place, after finding them', async () => {
    const seen = serve({ candidates: [aUnitMember({ id: 'K1', name: 'Kemi Ade', email: 'kemi@example.com', position: undefined })] });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Add a member' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a member to Media' });
    await user.type(within(dialog).getByLabelText('Find someone'), 'kemi');
    await user.click(within(dialog).getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(seen.candidateQueries.at(-1)).toMatchObject({ 'filter[search]': 'kemi' }));
    await user.click(await within(dialog).findByRole('radio', { name: 'Kemi Ade (kemi@example.com)' }));
    await user.click(within(dialog).getByRole('button', { name: /Place/ }));
    await user.click(await screen.findByRole('option', { name: 'Assistant leader' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Kemi Ade added to Media')).toBeInTheDocument();
    expect(seen.put).toEqual({ user: 'K1', body: { position: 'assistant' } });
  });

  test('asks who to add', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Add a member' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a member to Media' });
    expect(await within(dialog).findByText('No one found. Only active members of the church who aren’t in this unit show here.')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));

    expect(await within(dialog).findByText('Choose who to add.')).toBeInTheDocument();
    expect(seen.put).toBeNull();
  });

  test('changes a member’s place', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await rowOf('Ada Obi')).getByRole('button', { name: 'Actions for Ada Obi' }));
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual([
      'Make assistant leader',
      'Make member',
      'Remove from unit',
    ]);
    await user.click(screen.getByRole('menuitem', { name: 'Make assistant leader' }));

    expect(await screen.findByText('Ada Obi is now an assistant leader.')).toBeInTheDocument();
    expect(seen.put).toEqual({ user: 'A1', body: { position: 'assistant' } });
  });

  test('removes a member after asking', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await rowOf('Tobi Ola')).getByRole('button', { name: 'Actions for Tobi Ola' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Remove from unit' }));
    const confirm = await screen.findByRole('alertdialog', { name: 'Remove Tobi Ola from Media?' });
    await user.click(within(confirm).getByRole('button', { name: 'Remove' }));

    expect(await screen.findByText('Tobi Ola removed from Media')).toBeInTheDocument();
    expect(seen.removed).toEqual({ user: 'T1', body: null });
  });

  test('removing a Follow-up member who has people keeps them with them (phase B)', async () => {
    const followUp = aUnit({ ...FOLLOW_UP_UNIT, members_count: 2, leaders: [] });
    const seen = serve({ unit: followUp, members: [{ ...TOBI, open_people_count: 3 }, aUnitMember({ id: 'K1', name: 'Kemi Ade', open_people_count: 0 })] });
    const { user } = open(followUp);

    await user.click(within(await rowOf('Tobi Ola')).getByRole('button', { name: 'Actions for Tobi Ola' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Remove from unit' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Remove Tobi Ola from Follow-up?' });
    expect(dialog).toHaveTextContent('They’ll stop adding people. Their 3 open people stay with them until someone reassigns them.');
    expect(within(dialog).queryByRole('radio')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }));

    expect(await screen.findByText('Tobi Ola removed from Follow-up')).toBeInTheDocument();
    expect(seen.removed).toEqual({ user: 'T1', body: null });
  });

  test('says when no one is in the unit yet', async () => {
    serve({ members: [] });
    open();

    expect(await screen.findByRole('heading', { name: 'No one is in this unit yet' })).toBeInTheDocument();
  });

  test('while it loads, the banner’s shape with “Unit”', async () => {
    let release;
    serve();
    server.use(
      http.get(`${API}/units/U2`, () => new Promise((resolve) => {
        release = () => resolve(HttpResponse.json({ data: MEDIA }));
      })),
    );
    open();

    const heading = await screen.findByRole('heading', { level: 1, name: 'Unit' });
    const banner = heading.closest('[data-skeleton-banner]');
    expect([...banner.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Leaders', 'Assistant leaders', 'Members']);
    expect(banner.querySelector('[data-banner-actions]')).toBeNull();
    const skeleton = await screen.findByTestId('table-skeleton');
    expect(banner.compareDocumentPosition(skeleton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect([...skeleton.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(COLUMNS);
    await waitFor(() => expect(release).toBeTypeOf('function'));
    release();
    expect(await screen.findByRole('heading', { level: 1, name: 'Media' })).toBeInTheDocument();
  });

  test('a unit that isn’t there says so', async () => {
    server.use(http.get(`${API}/units/U404`, () => HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 })));
    renderWithApp({ route: '/dashboard/units/U404', session: aSession(), me: aMe('admin') });

    expect(await screen.findByRole('heading', { level: 1, name: 'Unit not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Units' })).toHaveAttribute('href', '/dashboard/units');
    expect(screen.getByRole('heading', { level: 1, name: 'Unit not found' }).closest('[data-not-found]')).toHaveClass('mx-auto', 'text-center');
  });

  test('a unit they may not open says Unit not found too (round 3A)', async () => {
    server.use(http.get(`${API}/units/U403`, () => HttpResponse.json({ message: 'Forbidden.', code: 'forbidden' }, { status: 403 })));
    renderWithApp({ route: '/dashboard/units/U403', session: aSession(), me: aMe('admin') });

    expect(await screen.findByRole('heading', { level: 1, name: 'Unit not found' })).toBeInTheDocument();
  });
});

describe('UnitPage for the unit’s leader', () => {
  const asLeader = { ...MEDIA, my_position: 'leader', can: { manage: true, appoint: false } };

  test('adds plain members, with no place to choose', async () => {
    const seen = serve({ unit: asLeader, candidates: [aUnitMember({ id: 'K1', name: 'Kemi Ade', email: 'kemi@example.com' })] });
    const { user } = open(asLeader, aMediaLeader());

    await user.click(await screen.findByRole('button', { name: 'Add a member' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a member to Media' });
    expect(within(dialog).queryByRole('button', { name: /Place/ })).not.toBeInTheDocument();
    await user.click(await within(dialog).findByRole('radio', { name: 'Kemi Ade (kemi@example.com)' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(seen.put).toEqual({ user: 'K1', body: { position: 'member' } }));
  });

  test('the banner says the viewer’s own place', async () => {
    serve({ unit: asLeader });
    open(asLeader, aMediaLeader());

    const banner = await screen.findByRole('region', { name: 'Media' });
    expect(banner.querySelector('[data-banner-labels]')).toHaveTextContent('You: Leader');
  });

  test('removes plain members, and has no actions for leaders', async () => {
    serve({ unit: asLeader });
    const { user } = open(asLeader, aMediaLeader());

    expect(within(await rowOf('Ada Obi')).queryByRole('button', { name: 'Actions for Ada Obi' })).not.toBeInTheDocument();
    await user.click(within(await rowOf('Tobi Ola')).getByRole('button', { name: 'Actions for Tobi Ola' }));
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual(['Remove from unit']);
  });
});
