import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anEvent, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Who registered (admins and super admins, item 9).
const FIRST = { timeout: 10_000 };
const ID = '01JEVENT000000000000000001';
const ROW = {
  id: '01JREG00000000000000000001',
  name: 'Ada Okafor',
  first_name: 'Ada',
  last_name: 'Okafor',
  phone: '+2348031234567',
  email: 'ada@example.com',
  answers: { service: 'Second' },
  account: null,
  created_at: '2026-12-10T09:00:00Z',
};

describe('EventRegistrationsPage', () => {
  test('lists who registered with their answers, searches in the body, and removes one', async () => {
    const searches = [];
    let removed = null;
    server.use(
      http.get(`${API}/events/${ID}`, () => HttpResponse.json({ data: anEvent() })),
      http.post(`${API}/events/${ID}/registrations/search`, async ({ request }) => {
        searches.push(await request.json());
        return HttpResponse.json(paginated([ROW]));
      }),
      http.delete(`${API}/events/${ID}/registrations/:registration`, ({ params }) => {
        removed = params.registration;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user, router } = renderWithApp({ route: `/dashboard/events/${ID}/registrations`, session: aSession(), me: aMe('admin') });

    const table = await screen.findByRole('table', { name: 'Registrations' }, FIRST);
    const row = within(table).getAllByRole('row')[1];
    expect(within(row).getByText('Ada Okafor')).toBeInTheDocument();
    expect(within(row).getByText('0803 123 4567')).toBeInTheDocument();
    expect(within(row).getByText('Which service?')).toBeInTheDocument();
    expect(within(row).getByText('Second')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Search registrations' }), 'Okafor');
    await user.click(screen.getByRole('button', { name: 'Search', exact: true }));
    await waitFor(() => expect(searches.at(-1)).toMatchObject({ search: 'Okafor' }));
    expect(router.state.location.search).toBe('');

    await user.click(within(row).getByRole('button', { name: 'Actions for Ada Okafor' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Remove' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(removed).toBe(ROW.id));
  });
});
