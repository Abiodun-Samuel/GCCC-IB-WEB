import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aUnit, aUnitMember, FOLLOW_UP_UNIT, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase Q item 7: an admin chooses a unit's leader and assistant leaders in one window.
const FOLLOW_UP = aUnit({
  ...FOLLOW_UP_UNIT,
  kind: 'follow_up',
  members_count: 6,
  leaders: [
    { id: 'L1', name: 'Chidi Lead', position: 'leader' },
    { id: 'L2', name: 'Bisi Help', position: 'assistant' },
  ],
});
const MEDIA = aUnit({ id: 'U2', name: 'Media', members_count: 3, leaders: [] });
const NONSO = aUnitMember({ id: 'M1', name: 'Nonso Member', email: 'nonso@example.com', position: 'member' });
const NORA = { id: 'C1', name: 'Nora New', email: 'nora@example.com', avatar_url: null };

/**
 * Serves the units, the searches (members first, then people not in the
 * unit) and each change of place, in order; `signedOut` lists who a change
 * signs out, `refuse` who it refuses.
 */
function serve({ units = [FOLLOW_UP, MEDIA], signedOut = [], refuse = [] } = {}) {
  const seen = { puts: [], searches: [] };
  server.use(
    http.get(`${API}/units`, () => HttpResponse.json(paginated(units))),
    http.get(`${API}/units/:unit/members`, ({ request }) => {
      seen.searches.push(['members', Object.fromEntries(new URL(request.url).searchParams)]);
      return HttpResponse.json(paginated([NONSO]));
    }),
    http.get(`${API}/units/:unit/candidates`, ({ request }) => {
      seen.searches.push(['candidates', Object.fromEntries(new URL(request.url).searchParams)]);
      return HttpResponse.json(paginated([NORA]));
    }),
    http.put(`${API}/units/:unit/members/:user`, async ({ params, request }) => {
      const { position } = await request.json();
      seen.puts.push([params.unit, params.user, position]);
      if (refuse.includes(params.user)) {
        return HttpResponse.json({ message: 'Their place changed meanwhile.', code: 'unit_conflict' }, { status: 409 });
      }
      return HttpResponse.json({
        data: aUnitMember({ id: params.user, position }),
        meta: { signed_out: signedOut.includes(params.user) },
      });
    }),
  );
  return seen;
}

/** Opens Choose leaders for a unit from its ⋯ menu on the Units page. */
async function openFor(unitName) {
  const utils = renderWithApp({ route: '/dashboard/units', session: aSession(), me: aMe('admin') });
  const table = await screen.findByRole('table', { name: 'Units' });
  await utils.user.click(within(table).getByRole('button', { name: `Actions for ${unitName}` }));
  await utils.user.click(await screen.findByRole('menuitem', { name: 'Choose leaders' }));
  const dialog = await screen.findByRole('dialog', { name: `Choose leaders for ${unitName}` });
  return { ...utils, dialog };
}

const placeOf = (dialog, name) =>
  within(within(dialog).getByRole('radiogroup', { name })).getAllByRole('radio').find((radio) => radio.checked)?.closest('label')
    ?.textContent;

async function search(user, dialog, words) {
  await user.type(within(dialog).getByLabelText('Find someone'), words);
  await user.click(within(dialog).getByRole('button', { name: 'Search' }));
}

describe('ChooseLeadersDialog', () => {
  test('shows each leader and assistant leader with their place, named for screen readers', async () => {
    serve();
    const { dialog } = await openFor('Follow-up');

    expect(placeOf(dialog, 'Chidi Lead')).toBe('Leader');
    expect(placeOf(dialog, 'Bisi Help')).toBe('Assistant leader');
    expect(within(dialog).getByText('Type a name or email to find someone.')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Someone new to the Follow-up unit is signed out, and signs in again with a code sent to their email.');
  });

  test('saves only what changed, and says who was signed out by it', async () => {
    const seen = serve({ signedOut: ['C1'] });
    const { user, dialog } = await openFor('Follow-up');

    await user.click(within(within(dialog).getByRole('radiogroup', { name: 'Bisi Help' })).getByRole('radio', { name: 'Leader' }));
    await search(user, dialog, 'no');
    await waitFor(() =>
      expect(seen.searches).toEqual([
        ['members', { 'filter[search]': 'no', per_page: '8' }],
        ['candidates', { 'filter[search]': 'no', per_page: '8' }],
      ]),
    );
    const found = await within(dialog).findByRole('list', { name: 'People found' });
    const rows = within(found).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Nonso MemberIn this unitnonso@example.comAdd',
      'Nora NewJoins the unitnora@example.comAdd',
    ]);
    await user.click(within(found).getByRole('button', { name: 'Add Nora New' }));

    expect(placeOf(dialog, 'Nora New')).toBe('Assistant leader');
    expect(within(within(dialog).getByRole('radiogroup', { name: 'Nora New' })).getAllByRole('radio')[0]).toHaveFocus();
    expect(within(dialog).queryByRole('button', { name: 'Add Nora New' })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Save leaders' }));

    expect(
      await screen.findByText('Leaders saved. Nora New was signed out: in the Follow-up unit they sign in with a code sent to their email.'),
    ).toBeInTheDocument();
    expect(seen.puts).toEqual([
      [FOLLOW_UP.id, 'L2', 'leader'],
      [FOLLOW_UP.id, 'C1', 'assistant'],
    ]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('takes a leader’s place away, leaving them in the unit', async () => {
    const seen = serve();
    const { user, dialog } = await openFor('Follow-up');

    await user.click(within(within(dialog).getByRole('radiogroup', { name: 'Chidi Lead' })).getByRole('radio', { name: 'Not a leader' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save leaders' }));

    expect(await screen.findByText('Leaders saved.')).toBeInTheDocument();
    expect(seen.puts).toEqual([[FOLLOW_UP.id, 'L1', 'member']]);
  });

  test('makes the first one picked the leader when the unit has none, and asks nothing when nothing changed', async () => {
    const seen = serve();
    const { user, dialog } = await openFor('Media');

    expect(within(dialog).getByText('No leader yet.')).toBeInTheDocument();
    expect(dialog).not.toHaveTextContent('signed out');
    await search(user, dialog, 'nonso');
    await user.click(await within(dialog).findByRole('button', { name: 'Add Nonso Member' }));
    expect(placeOf(dialog, 'Nonso Member')).toBe('Leader');
    await user.click(within(within(dialog).getByRole('radiogroup', { name: 'Nonso Member' })).getByRole('radio', { name: 'Not a leader' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save leaders' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(seen.puts).toEqual([]);
  });

  test('stops at a change the API refuses and says why, keeping the window open', async () => {
    const seen = serve({ refuse: ['L2'] });
    const { user, dialog } = await openFor('Follow-up');

    await user.click(within(within(dialog).getByRole('radiogroup', { name: 'Chidi Lead' })).getByRole('radio', { name: 'Assistant leader' }));
    await user.click(within(within(dialog).getByRole('radiogroup', { name: 'Bisi Help' })).getByRole('radio', { name: 'Leader' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save leaders' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Couldn’t save Bisi Help’s place. Their place changed meanwhile.');
    expect(seen.puts).toEqual([
      [FOLLOW_UP.id, 'L1', 'assistant'],
      [FOLLOW_UP.id, 'L2', 'leader'],
    ]);
    expect(screen.getByRole('dialog', { name: 'Choose leaders for Follow-up' })).toBeInTheDocument();
  });

  test('says when no one is found', async () => {
    serve();
    server.use(
      http.get(`${API}/units/:unit/members`, () => HttpResponse.json(paginated([]))),
      http.get(`${API}/units/:unit/candidates`, () => HttpResponse.json(paginated([]))),
    );
    const { user, dialog } = await openFor('Media');

    await search(user, dialog, 'zz');

    expect(await within(dialog).findByText('No one found. Only active members of the church show here.')).toBeInTheDocument();
  });
});
