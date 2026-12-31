import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { anUsher, aUnit, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase F (spec 12): a member's units on Home; for a unit they lead, how many members it has (absences went in phase O).
const USHERING = '01JUNITUSHER00000000000000';
const openAs = (me) => renderWithApp({ route: '/dashboard', session: aSession(), me });
const leader = () =>
  anUsher({
    account: { units: [{ id: USHERING, name: 'Ushering', kind: null, position: 'leader' }] },
    access: { led_unit_ids: [USHERING] },
  });

describe('UnitsPanel', () => {
  test('shows each unit and, for those they lead, its members linking to the unit', async () => {
    server.use(
      http.get(`${API}/units`, () =>
        HttpResponse.json(
          paginated([aUnit({ id: USHERING, name: 'Ushering', members_count: 12 })]),
        ),
      ),
    );
    openAs(leader());

    const units = await screen.findByRole('region', { name: 'Your units' });
    expect(within(units).getByText('Ushering')).toBeInTheDocument();
    expect(within(units).getByText('(Leader)')).toBeInTheDocument();
    expect(
      await within(units).findByRole('link', { name: '12 members' }),
    ).toHaveAttribute('href', `/dashboard/units/${USHERING}`);
  });

  test('while a led unit’s counts load there is a line for them, and if they can’t load it says so (final review)', async () => {
    server.use(http.get(`${API}/units`, () => new Promise(() => {})));
    const loading = openAs(leader());
    const units = await screen.findByRole('region', { name: 'Your units' });
    expect(units.querySelectorAll('[data-skeleton-unit-counts]')).toHaveLength(1);
    loading.unmount();

    server.use(
      http.get(`${API}/units`, () =>
        HttpResponse.json({ message: 'Server error.', code: 'server_error' }, { status: 500 }),
      ),
    );
    openAs(leader());
    const failed = await screen.findByRole('region', { name: 'Your units' });
    expect(
      await within(failed).findByText('Its members couldn’t load.', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  test('a plain member of a unit sees its name and place only', async () => {
    let asked = false;
    server.use(
      http.get(`${API}/units`, () => {
        asked = true;
        return HttpResponse.json(paginated([]));
      }),
    );
    openAs(anUsher());

    const units = await screen.findByRole('region', { name: 'Your units' });
    expect(within(units).getByText('(Member)')).toBeInTheDocument();
    expect(within(units).queryByRole('link')).not.toBeInTheDocument();
    expect(asked).toBe(false);
  });
});
