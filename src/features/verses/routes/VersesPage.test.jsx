import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aVerse, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The verses of the day, for admins (owner, 2026-12-11: "Built-in KJV list + admin picks").
const FIRST = { timeout: 10_000 };
const ADMIN = { session: aSession(), me: aMe('admin') };
const OWN = aVerse({ id: '01JVERSE000000000000000002', reference: 'Psalm 100:4', text: 'Enter into his gates with thanksgiving.', builtin: false });

function admin() {
  const sent = [];
  const keep = (name) => async ({ request, params }) => {
    const body = request.method === 'DELETE' ? null : await request.json();
    sent.push({ name, params: { ...params }, body });
    return request.method === 'DELETE' ? new HttpResponse(null, { status: 204 }) : HttpResponse.json({ data: { ...OWN, ...(body ?? {}) } }, { status: name === 'add' ? 201 : 200 });
  };
  server.use(
    http.get(`${API}/verses`, () => HttpResponse.json(paginated([aVerse(), OWN], { per_page: 50 }))),
    http.get(`${API}/verses/pins`, () => HttpResponse.json({ data: [{ date: '2026-12-25', verse: OWN }] })),
    http.post(`${API}/verses`, keep('add')),
    http.patch(`${API}/verses/:verse`, keep('update')),
    http.delete(`${API}/verses/:verse`, keep('delete')),
    http.put(`${API}/verses/pins/:date`, keep('pin')),
    http.delete(`${API}/verses/pins/:date`, keep('unpin')),
  );
  return sent;
}

describe('VersesPage', () => {
  test('lists the verses, built in ones marked, with the days chosen ahead', async () => {
    admin();
    renderWithApp({ route: '/dashboard/verses', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Verses' }, FIRST);
    const [builtin, own] = within(table).getAllByRole('row').slice(1);
    expect(within(builtin).getByText('Built in')).toBeInTheDocument();
    expect(within(own).getByText('Psalm 100:4')).toBeInTheDocument();
    const pins = screen.getByRole('region', { name: 'Chosen days' });
    expect(await within(pins).findByText('Fri 25 Dec 2026')).toBeInTheDocument();
    expect(pins).toHaveTextContent('Psalm 100:4');
  });

  test('adds a verse, hides a built-in one (it can’t be edited) and deletes the church’s own', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/verses', ...ADMIN });

    await user.click(await screen.findByRole('button', { name: 'Add a verse' }, FIRST));
    const dialog = await screen.findByRole('dialog', { name: 'Add a verse' });
    await user.type(within(dialog).getByLabelText('Reference'), 'Psalm 100:4');
    await user.type(within(dialog).getByLabelText('Words'), 'Enter into his gates with thanksgiving.');
    await user.click(within(dialog).getByRole('button', { name: 'Add verse' }));
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'add', params: {}, body: { reference: 'Psalm 100:4', text: 'Enter into his gates with thanksgiving.', translation: 'KJV' } }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const table = screen.getByRole('table', { name: 'Verses' });
    await user.click(within(table).getByRole('button', { name: 'Actions for Psalm 23:1' }));
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Hide' }));
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'update', params: { verse: '01JVERSE000000000000000001' }, body: { active: false } }));

    await user.click(within(table).getByRole('button', { name: 'Actions for Psalm 100:4' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete verse' }));
    await waitFor(() => expect(sent.at(-1).name).toBe('delete'));
  });

  test('chooses a verse for a day ahead', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/verses', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Verses' }, FIRST);
    await user.click(within(table).getByRole('button', { name: 'Actions for Psalm 100:4' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Choose for a day' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose Psalm 100:4 for a day' });
    const [day] = within(within(dialog).getByRole('group', { name: 'Day' })).getAllByRole('spinbutton');
    await user.click(day);
    await user.keyboard('01012030');
    await user.click(within(dialog).getByRole('button', { name: 'Choose verse' }));
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'pin', params: { date: '2030-01-01' }, body: { verse_id: OWN.id } }));
  });

  test('a hidden verse can’t be chosen for a day', async () => {
    admin();
    server.use(http.get(`${API}/verses`, () => HttpResponse.json(paginated([aVerse({ active: false })], { per_page: 50 }))));
    const { user } = renderWithApp({ route: '/dashboard/verses', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Verses' }, FIRST);
    expect(within(table).getByText('Hidden')).toBeInTheDocument();
    await user.click(within(table).getByRole('button', { name: 'Actions for Psalm 23:1' }));
    expect(await screen.findByRole('menuitem', { name: 'Show' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Choose for a day' })).not.toBeInTheDocument();
  });

  test('while the verses load, the table keeps its columns', async () => {
    admin();
    server.use(http.get(`${API}/verses`, () => new Promise(() => {})));
    renderWithApp({ route: '/dashboard/verses', ...ADMIN });

    await screen.findByRole('heading', { name: 'Bible verses' }, FIRST);
    const headers = within(screen.getByTestId('table-skeleton')).getAllByRole('columnheader', { hidden: true });
    expect(headers.map((header) => header.textContent)).toEqual(['Verse', 'Words', 'Actions']);
  });

  test('removes a chosen day', async () => {
    const sent = admin();
    const { user } = renderWithApp({ route: '/dashboard/verses', ...ADMIN });

    const pins = await screen.findByRole('region', { name: 'Chosen days' }, FIRST);
    await user.click(await within(pins).findByRole('button', { name: 'Remove the verse chosen for Fri 25 Dec 2026' }));
    await waitFor(() => expect(sent.at(-1)).toEqual({ name: 'unpin', params: { date: '2026-12-25' }, body: null }));
  });
});
