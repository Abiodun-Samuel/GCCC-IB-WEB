import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aStopReason, someFollowUpStatuses } from '@/test/fixtures';
import { titleIconsOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The church's follow-up statuses, for admins (phase M; owner, 2026-12-11:
// "Names and stop reasons"): the journey's stages renamed, described and
// coloured; the stop reasons added, changed, reordered, retired and restored.
const FIRST = { timeout: 10_000 };
const ROUTE = '/dashboard/settings/follow-up-statuses';
const ADMIN = { session: aSession(), me: aMe('admin') };
const RETIRED = { key: 'moved_away', active: false };

function serve(changes = { reasons: [RETIRED] }) {
  const statuses = someFollowUpStatuses(changes);
  const sent = [];
  const keep = (name) => async ({ request, params }) => {
    const body = await request.json();
    sent.push({ name, params: { ...params }, body });
    return HttpResponse.json({ data: body }, { status: name === 'add' ? 201 : 200 });
  };
  server.use(
    http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ data: statuses })),
    http.patch(`${API}/follow-up/stages/:stage`, keep('stage')),
    http.post(`${API}/follow-up/stop-reasons`, keep('add')),
    http.post(`${API}/follow-up/stop-reasons/order`, keep('order')),
    http.patch(`${API}/follow-up/stop-reasons/:stopReason`, keep('reason')),
  );
  return { sent, statuses };
}

const open = () => renderWithApp({ route: ROUTE, ...ADMIN });
const rowsOf = (table) => within(table).getAllByRole('row').slice(1);
const idOf = (statuses, key) => statuses.stop_reasons.find((reason) => reason.key === key).id;

describe('FollowUpStatusesPage', () => {
  test('lists the stages in the journey’s order and the reasons in the church’s, each with what it means', async () => {
    serve();
    open();

    const stages = await screen.findByRole('table', { name: 'Journey stages' }, FIRST);
    expect(rowsOf(stages).map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
      'Not contacted',
      'Contact made',
      'Invited back',
      'Second timer',
      'Third timer',
      'Fourth timer',
      'Fully integrated',
    ]);
    expect(rowsOf(stages)[0]).toHaveTextContent('Added, and nobody has reached them yet.');

    const reasons = screen.getByRole('table', { name: 'Stop reasons' });
    const [visiting, , moved, , declined] = rowsOf(reasons);
    expect(visiting).toHaveTextContent('Built in');
    expect(visiting).toHaveTextContent('First timers only');
    expect(moved).toHaveTextContent('Retired');
    expect(declined).toHaveTextContent('Stops all contact');
  });

  test('renames, describes and recolours a stage', async () => {
    const { sent } = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Edit Contact made' }, FIRST));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Contact made' });
    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Reached');
    await user.click(within(dialog).getByRole('radio', { name: 'Green' }));
    expect(within(dialog).getByText('Reached', { selector: 'span' })).toHaveClass('bg-success-soft');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'stage',
        params: { stage: 'contact_made' },
        body: { label: 'Reached', description: 'Someone from the Glory Team has reached them.', colour: 'success' },
      }),
    );
    expect(await screen.findByText('Stage saved')).toBeInTheDocument();
  });

  test('shows the API’s refusal on the field it’s about', async () => {
    serve();
    server.use(
      http.patch(`${API}/follow-up/stages/:stage`, () =>
        HttpResponse.json({ message: 'Invalid', errors: { label: ['Another stage has that name.'] } }, { status: 422 }),
      ),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Edit Invited back' }, FIRST));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Invited back' });
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await within(dialog).findByText('Another stage has that name.')).toBeInTheDocument();
  });

  test('adds a reason of the church’s own; a blank description goes as none', async () => {
    const { sent } = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Add a stop reason' }, FIRST));
    const dialog = await screen.findByRole('dialog', { name: 'Add a stop reason' });
    await user.click(within(dialog).getByRole('button', { name: 'Add reason' }));
    expect(await within(dialog).findByText('Give the reason a name.')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Name'), 'Serving elsewhere');
    await user.click(within(dialog).getByRole('button', { name: 'Add reason' }));

    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'add', params: {}, body: { label: 'Serving elsewhere', description: null } }));
    expect(await screen.findByText('Reason added')).toBeInTheDocument();
  });

  test('retires and restores a reason; the declined one can’t be retired', async () => {
    const { sent, statuses } = serve();
    const { user } = open();

    const reasons = await screen.findByRole('table', { name: 'Stop reasons' }, FIRST);
    await user.click(within(reasons).getByRole('button', { name: 'Actions for Not reachable' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Retire' }));
    await waitFor(() =>
      expect(sent.at(-1)).toEqual({ name: 'reason', params: { stopReason: idOf(statuses, 'not_reachable') }, body: { active: false } }),
    );
    expect(await screen.findByText('Not reachable retired')).toBeInTheDocument();

    await user.click(within(reasons).getByRole('button', { name: 'Actions for Moved away' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Restore' }));
    await waitFor(() =>
      expect(sent.at(-1)).toEqual({ name: 'reason', params: { stopReason: idOf(statuses, 'moved_away') }, body: { active: true } }),
    );

    await user.click(within(reasons).getByRole('button', { name: 'Actions for Declined follow-up' }));
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Retire' })).not.toBeInTheDocument();
  });

  test('edits a built-in reason’s words, saying its rules stay', async () => {
    const { sent, statuses } = serve();
    const { user } = open();

    const reasons = await screen.findByRole('table', { name: 'Stop reasons' }, FIRST);
    await user.click(within(reasons).getByRole('button', { name: 'Actions for Currently travelling' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Currently travelling' });
    expect(dialog).toHaveTextContent('Built in: its rules stay the app’s. Pauses until they’re back.');
    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Away');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(sent.at(-1)).toEqual({
        name: 'reason',
        params: { stopReason: idOf(statuses, 'currently_travelling') },
        body: { label: 'Away', description: 'Away for a while; follow-up picks up again when they’re back.' },
      }),
    );
    expect(await screen.findByText('Reason saved')).toBeInTheDocument();
  });

  test('moves a reason up or down, sending the whole order; the first can’t go up, the last can’t go down', async () => {
    const custom = aStopReason();
    const { sent, statuses } = serve({ reasons: [custom] });
    const { user } = open();
    const ids = statuses.stop_reasons.map((reason) => reason.id);

    const reasons = await screen.findByRole('table', { name: 'Stop reasons' }, FIRST);
    await user.click(within(reasons).getByRole('button', { name: 'Actions for Currently travelling' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Move up' }));
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'order', params: {}, body: { ids: [ids[1], ids[0], ...ids.slice(2)] } }));

    await user.click(within(reasons).getByRole('button', { name: 'Actions for Just visiting' }));
    expect(await screen.findByRole('menuitem', { name: 'Move down' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Move up' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(within(reasons).getByRole('button', { name: `Actions for ${custom.label}` }));
    expect(await screen.findByRole('menuitem', { name: 'Move up' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Move down' })).not.toBeInTheDocument();
  });

  test('each section’s title has its round icon (design A)', async () => {
    serve();
    open();

    await screen.findByRole('table', { name: 'Stop reasons' }, FIRST);
    for (const name of ['Journey stages', 'Stop reasons']) {
      expect(titleIconsOf(screen.getByRole('region', { name })), name).toHaveLength(1);
    }
  });

  test('while the statuses load, both tables keep their columns', async () => {
    serve();
    server.use(http.get(`${API}/follow-up/statuses`, () => new Promise(() => {})));
    open();

    await screen.findByRole('heading', { level: 1, name: 'Follow-up statuses' }, FIRST);
    expect(screen.getByRole('heading', { level: 2, name: 'Journey stages' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Stop reasons' })).toBeInTheDocument();
    const [stages, reasons] = screen.getAllByTestId('table-skeleton');
    const headers = (skeleton) =>
      within(skeleton)
        .getAllByRole('columnheader', { hidden: true })
        .map((header) => header.textContent);
    expect(headers(stages)).toEqual(['Stage', 'What it means', 'Actions']);
    expect(headers(reasons)).toEqual(['Reason', 'What it means', 'Actions']);
  });

  test('says so when the statuses can’t load, with a way to try again', async () => {
    serve();
    server.use(http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ message: 'Down' }, { status: 503 })));
    open();

    expect(await screen.findByRole('button', { name: /Try again/ }, FIRST)).toBeInTheDocument();
  });
});
