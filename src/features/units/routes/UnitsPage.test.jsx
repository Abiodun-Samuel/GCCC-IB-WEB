import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { saveFile } from '@/lib/files/saveFile';
import { aFollowUpLeader, aMe, aUnit, FOLLOW_UP_UNIT, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

vi.mock('@/lib/files/saveFile', () => ({ saveFile: vi.fn() }));

const FOLLOW_UP = aUnit({
  ...FOLLOW_UP_UNIT,
  members_count: 6,
  leaders: [
    { id: 'L1', name: 'Chidi Lead', position: 'leader' },
    { id: 'L2', name: 'Bisi Help', position: 'assistant' },
  ],
});
const MEDIA = aUnit({ id: 'U2', name: 'Media', members_count: 0, leaders: [] });
const USHERING = aUnit({ id: 'U3', name: 'Ushering', kind: 'ushering', members_count: 4, leaders: [] });
const COLUMNS = ['Unit', 'Leaders', 'Members', 'Actions'];
const ADMIN_MENU = [
  'View members',
  'Add a member',
  'Choose leaders',
  'Email the unit',
  'Download the list (Excel)',
  'Download the list (PDF)',
  'Let it record attendance',
  'Rename',
  'Delete',
];

/** Serves the units list, and records what the create, rename, delete, attendance and report calls saw. */
function serve(units = [FOLLOW_UP, MEDIA, USHERING]) {
  let list = [...units];
  const seen = { created: null, renamed: null, deleted: null, attendance: null, reports: [] };
  server.use(
    http.get(`${API}/units`, () => HttpResponse.json(paginated(list))),
    http.put(`${API}/attendance/unit`, async ({ request }) => {
      seen.attendance = await request.json();
      list = list.map((unit) => ({
        ...unit,
        kind: unit.id === seen.attendance.unit_id ? 'ushering' : unit.kind === 'ushering' ? null : unit.kind,
      }));
      const chosen = list.find((unit) => unit.id === seen.attendance.unit_id);
      return HttpResponse.json({ data: { unit: { id: chosen.id, name: chosen.name } } });
    }),
    http.get(`${API}/reports/members`, ({ request }) => {
      seen.reports.push(Object.fromEntries(new URL(request.url).searchParams));
      return new HttpResponse('file', { headers: { 'Content-Type': 'application/octet-stream' } });
    }),
    http.post(`${API}/units`, async ({ request }) => {
      seen.created = await request.json();
      const unit = aUnit({ id: 'U9', name: seen.created.name, members_count: 0, leaders: [] });
      list = [...list, unit];
      return HttpResponse.json({ data: unit }, { status: 201 });
    }),
    http.patch(`${API}/units/:id`, async ({ params, request }) => {
      seen.renamed = { id: params.id, body: await request.json() };
      list = list.map((unit) => (unit.id === params.id ? { ...unit, ...seen.renamed.body } : unit));
      return HttpResponse.json({ data: list.find((unit) => unit.id === params.id) });
    }),
    http.delete(`${API}/units/:id`, ({ params }) => {
      seen.deleted = params.id;
      list = list.filter((unit) => unit.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return seen;
}

const open = (me = aMe('admin')) => renderWithApp({ route: '/dashboard/units', session: aSession(), me });
const rowOf = async (name) => {
  const table = await screen.findByRole('table', { name: 'Units' });
  return within(table).getAllByRole('row').find((row) => row.textContent.includes(name));
};
/** Opens a unit's ⋯ menu and gives its items' names. */
const menuOf = async (user, rowText, unitName) => {
  await user.click(within(await rowOf(rowText)).getByRole('button', { name: `Actions for ${unitName}` }));
  return (await screen.findAllByRole('menuitem')).map((item) => item.textContent);
};

describe('UnitsPage for the admin (ADR 0022)', () => {
  test('lists the units with their leaders and member counts; the Follow-up unit is marked', async () => {
    serve();
    open();

    const table = await screen.findByRole('table', { name: 'Units' });
    expect(screen.getByRole('heading', { level: 1, name: 'Units' })).toBeInTheDocument();
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(COLUMNS);
    const followUp = await rowOf('Chidi Lead');
    expect(within(followUp).getByRole('link', { name: 'Follow-up' })).toHaveAttribute('href', `/dashboard/units/${FOLLOW_UP_UNIT.id}`);
    expect(within(followUp).getByText('Works with people')).toBeInTheDocument();
    expect(followUp).toHaveTextContent('Chidi Lead (Leader)');
    expect(followUp).toHaveTextContent('Bisi Help (Assistant leader)');
    expect(followUp).toHaveTextContent('6');
    const media = await rowOf('Media');
    expect(media).toHaveTextContent('No leader yet');
    expect(media).toHaveTextContent('0');
  });

  test('adds a unit', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'New unit' }));
    const dialog = await screen.findByRole('dialog', { name: 'New unit' });
    await user.type(within(dialog).getByLabelText('Name'), '  Prayer ');
    await user.click(within(dialog).getByRole('button', { name: 'Add unit' }));

    expect(await screen.findByText('Unit added')).toBeInTheDocument();
    expect(seen.created).toEqual({ name: 'Prayer' });
    expect(await rowOf('Prayer')).toBeInTheDocument();
  });

  test('asks for a name', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'New unit' }));
    const dialog = await screen.findByRole('dialog', { name: 'New unit' });
    await user.click(within(dialog).getByRole('button', { name: 'Add unit' }));

    expect(await within(dialog).findByText('Name the unit.')).toBeInTheDocument();
    expect(seen.created).toBeNull();
  });

  test('renames a unit', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await rowOf('Media')).getByRole('button', { name: 'Actions for Media' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));
    const dialog = await screen.findByRole('dialog', { name: 'Rename Media' });
    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Media and sound');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Unit renamed')).toBeInTheDocument();
    expect(seen.renamed).toEqual({ id: 'U2', body: { name: 'Media and sound' } });
  });

  test('offers every action on a unit, in groups; the Follow-up unit keeps no attendance and has no Delete', async () => {
    serve();
    const { user } = open();

    expect(await menuOf(user, 'Media', 'Media')).toEqual(ADMIN_MENU);
    for (const [section, first] of [['People', 'View members'], ['Reach them', 'Email the unit'], ['The unit', 'Let it record attendance']]) {
      expect(within(screen.getByRole('group', { name: section })).getAllByRole('menuitem')[0]).toHaveTextContent(first);
    }
    await user.keyboard('{Escape}');

    expect(await menuOf(user, 'Chidi Lead', 'Follow-up')).toEqual(
      ADMIN_MENU.filter((item) => !['Let it record attendance', 'Delete'].includes(item)),
    );
    await user.keyboard('{Escape}');

    expect(await menuOf(user, 'Ushering', 'Ushering')).not.toContain('Let it record attendance');
  });

  test('marks the unit that records attendance', async () => {
    serve();
    open();

    expect(within(await rowOf('Ushering')).getByText('Records attendance')).toBeInTheDocument();
    expect(within(await rowOf('Media')).queryByText('Records attendance')).not.toBeInTheDocument();
  });

  test('View members opens the unit’s page', async () => {
    serve();
    const { user, router } = open();

    await menuOf(user, 'Media', 'Media');
    await user.click(screen.getByRole('menuitem', { name: 'View members' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/units/U2'));
  });

  test('Add a member opens the add window for that unit', async () => {
    serve();
    server.use(http.get(`${API}/units/:id/candidates`, () => HttpResponse.json(paginated([]))));
    const { user } = open();

    await menuOf(user, 'Media', 'Media');
    await user.click(screen.getByRole('menuitem', { name: 'Add a member' }));

    expect(await screen.findByRole('dialog', { name: 'Add a member to Media' })).toBeInTheDocument();
  });

  test('Email the unit starts a message to that unit', async () => {
    serve();
    const { user, router } = open();

    await menuOf(user, 'Media', 'Media');
    await user.click(screen.getByRole('menuitem', { name: 'Email the unit' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages/new'));
    expect(router.state.location.search).toBe('?audience=unit&unit=U2');
  });

  describe('downloads', () => {
    beforeEach(() => {
      vi.useFakeTimers({ now: new Date('2026-12-10T10:00:00Z'), toFake: ['Date'] });
      vi.mocked(saveFile).mockClear();
    });
    afterEach(() => vi.useRealTimers());

    test('downloads that unit’s list as Excel or PDF', async () => {
      const seen = serve();
      const { user } = open();

      await menuOf(user, 'Media', 'Media');
      await user.click(screen.getByRole('menuitem', { name: 'Download the list (Excel)' }));
      await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), 'Media members 2026-12-10.xlsx'));

      await menuOf(user, 'Media', 'Media');
      await user.click(screen.getByRole('menuitem', { name: 'Download the list (PDF)' }));
      await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), 'Media members 2026-12-10.pdf'));

      expect(seen.reports).toEqual([
        { unit: 'U2', format: 'xlsx' },
        { unit: 'U2', format: 'pdf' },
      ]);
    });
  });

  test('lets another unit record attendance after asking, naming the unit that stops, and shows the change', async () => {
    const seen = serve();
    const { user } = open();

    await menuOf(user, 'Media', 'Media');
    await user.click(screen.getByRole('menuitem', { name: 'Let it record attendance' }));
    const confirm = await screen.findByRole('alertdialog', { name: 'Let Media record attendance?' });
    expect(confirm).toHaveTextContent('Everyone in Media will record attendance, and its leaders will finalise it. Ushering will stop.');
    await user.click(within(confirm).getByRole('button', { name: 'Let it record attendance' }));

    expect(await screen.findByText('Media records attendance now.')).toBeInTheDocument();
    expect(seen.attendance).toEqual({ unit_id: 'U2' });
    await waitFor(async () => expect(within(await rowOf('Media')).getByText('Records attendance')).toBeInTheDocument());
    expect(within(await rowOf('Ushering')).queryByText('Records attendance')).not.toBeInTheDocument();
  });

  test('deletes a unit after asking', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await rowOf('Media')).getByRole('button', { name: 'Actions for Media' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    const confirm = await screen.findByRole('alertdialog', { name: 'Delete Media?' });
    expect(confirm).toHaveTextContent('Everyone in it leaves it. This can’t be undone.');
    await user.click(within(confirm).getByRole('button', { name: 'Delete unit' }));

    expect(await screen.findByText('Unit deleted')).toBeInTheDocument();
    expect(seen.deleted).toBe('U2');
  });

  test('says when there are no units yet', async () => {
    serve([]);
    open();

    expect(await screen.findByRole('heading', { name: 'No units yet' })).toBeInTheDocument();
  });

  test('while loading, it shows the table’s own columns and caption', async () => {
    let release;
    server.use(
      http.get(`${API}/units`, () => new Promise((resolve) => {
        release = () => resolve(HttpResponse.json(paginated([MEDIA])));
      })),
    );
    open();

    const skeleton = await screen.findByTestId('table-skeleton');
    expect([...skeleton.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(COLUMNS);
    await waitFor(() => expect(release).toBeTypeOf('function'));
    release();
    expect(await screen.findByRole('table', { name: 'Units' })).toBeInTheDocument();
  });
});

describe('UnitsPage for a unit’s leader', () => {
  test('lists only the units they lead, with no New unit, and only View members and Add a member', async () => {
    serve([{ ...FOLLOW_UP, can: { manage: true, appoint: false } }]);
    const { user } = open(aFollowUpLeader());

    const table = await screen.findByRole('table', { name: 'Units' });
    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(COLUMNS);
    expect(within(table).getByRole('link', { name: 'Follow-up' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New unit' })).not.toBeInTheDocument();
    expect(await menuOf(user, 'Chidi Lead', 'Follow-up')).toEqual(['View members', 'Add a member']);
  });

  test('a member who leads no unit can’t open the page', async () => {
    serve();
    open(aMe('worker'));

    expect(await screen.findByRole('heading', { name: 'You don’t have access to this page' })).toBeInTheDocument();
  });
});
