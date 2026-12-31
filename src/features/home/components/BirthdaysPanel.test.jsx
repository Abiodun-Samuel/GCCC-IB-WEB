import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { anUsher, aSignedInPerson, aTeamBirthday } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase F (spec 12; owner, 2026-12-10): the Glory Team's birthdays this month, on every Glory Team member's Home.
const openAs = (me) => renderWithApp({ route: '/dashboard', session: aSession(), me });

describe('BirthdaysPanel', () => {
  test('lists this month’s birthdays and marks today’s', async () => {
    server.use(
      http.get(`${API}/glory-team/birthdays`, () =>
        HttpResponse.json({
          data: [
            aTeamBirthday({ account_id: 'A1', name: 'Ada Obi', date: '2026-12-10', today: true }),
            aTeamBirthday({ account_id: 'A2', name: 'Kemi Ade', date: '2026-12-24' }),
          ],
        }),
      ),
    );
    openAs(anUsher());

    const birthdays = await screen.findByRole('region', { name: 'Birthdays this month' });
    const list = await within(birthdays).findByRole('list', { name: 'Birthdays' });
    const [ada, kemi] = within(list).getAllByRole('listitem');
    expect(ada).toHaveTextContent('Ada Obi');
    expect(ada).toHaveTextContent('Today');
    expect(kemi).toHaveTextContent('Kemi Ade');
    expect(kemi).toHaveTextContent('Thu 24 Dec');
    expect(kemi).not.toHaveTextContent('Today');
  });

  test('says when there are none', async () => {
    openAs(anUsher());

    const birthdays = await screen.findByRole('region', { name: 'Birthdays this month' });
    expect(
      await within(birthdays).findByText('No birthdays in the Glory Team this month.'),
    ).toBeInTheDocument();
  });

  test('isn’t on the Home of someone outside the Glory Team', async () => {
    openAs(aSignedInPerson('member'));

    await screen.findByRole('region', { name: 'Next service' });
    expect(screen.queryByRole('region', { name: 'Birthdays this month' })).not.toBeInTheDocument();
  });

  test('while loading, it mirrors the panel', async () => {
    server.use(http.get(`${API}/glory-team/birthdays`, () => new Promise(() => {})));
    openAs(anUsher());

    const birthdays = await screen.findByRole('region', { name: 'Birthdays this month' });
    expect(birthdays.querySelectorAll('[data-skeleton-birthday]')).toHaveLength(3);
  });
});
