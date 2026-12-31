import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aPerson } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

/** Opens `person`'s page under its own list, as a Follow-up member, with an empty timeline. */
function openPage(person, role = 'worker') {
  server.use(
    http.get(`${API}/people/${person.id}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${person.id}/timeline`, () =>
      HttpResponse.json({ data: [], links: {}, meta: { next_cursor: null } }),
    ),
  );
  const list = person.membership === 'member' ? 'members' : 'first-timers';
  return renderWithApp({ route: `/dashboard/${list}/${person.id}`, session: aSession(), me: aMe(role) });
}

const A_MEMBER = {
  membership: 'member',
  glory_team: true,
  has_account: true,
  journey_status: null,
  source: null,
  reached_on: null,
  reached_place: null,
  member_since: '2025-03-02',
  units: [
    { id: '01JUNIT0000000000000000001', name: 'Choir', position: null },
    { id: '01JUNIT0000000000000000002', name: 'Ushering', position: 'leader' },
  ],
};

const banner = () => screen.findByRole('region', { name: 'Ada Okafor' });

describe('the banner at the top of a person’s page (design A, 2026-12-22)', () => {
  test('is a region named by the h1, with the kind, the status and the four facts', async () => {
    openPage(aPerson());

    const region = await banner();
    expect(within(region).getByRole('heading', { level: 1, name: 'Ada Okafor' })).toBeInTheDocument();
    expect(region).toHaveTextContent('First timer');
    expect(region).toHaveTextContent('Not contacted');
    expect(region).toHaveTextContent('Follows them upTunde Adebayo');
    expect(region).toHaveTextContent('How they came inEvangelism');
    expect(region).toHaveTextContent('Added on17 Nov 2026');
    expect(region).toHaveTextContent('BirthdayNot given');
    expect(region).not.toHaveTextContent('Glory Team');
    // The actions sit in the banner, on its dark colour.
    const actions = within(region).getByRole('group', { name: 'Actions' });
    expect(within(actions).getByRole('button', { name: 'Record what happened' })).toHaveClass('bg-primary-400');
    expect(within(actions).getByRole('link', { name: /WhatsApp/ })).toHaveClass('border-on-feature/30');
  });

  test('a member’s banner shows Member since and Units, and no journey', async () => {
    openPage(aPerson(A_MEMBER));

    const region = await banner();
    expect(region).toHaveTextContent('Member');
    expect(region).toHaveTextContent('Glory Team');
    expect(region).toHaveTextContent('Can sign in');
    expect(region).toHaveTextContent('Member since2 Mar 2025');
    expect(region).toHaveTextContent('UnitsChoir, Ushering');
    expect(region).not.toHaveTextContent('How they came in');
    expect(region).not.toHaveTextContent('Not contacted');
  });

  test('a member with nothing given has the banner say so', async () => {
    openPage(aPerson({ ...A_MEMBER, member_since: null, units: [], birthday: null, assigned_to: null }));

    const region = await banner();
    expect(region).toHaveTextContent('Follows them upNobody yet');
    expect(region).toHaveTextContent('Member sinceNot given');
    expect(region).toHaveTextContent('UnitsNot in a unit yet');
    expect(region).toHaveTextContent('BirthdayNot given');
  });

  test('the banner’s name and facts wrap rather than overflow', async () => {
    openPage(aPerson({ name: 'Oluwaseyifunmi Adebayo-Ogunleye', assigned_to: { id: 'A1', name: 'Babatunde Oluwadamilare' } }));

    const region = await screen.findByRole('region', { name: 'Oluwaseyifunmi Adebayo-Ogunleye' });
    expect(within(region).getByRole('heading', { level: 1 })).toHaveClass('wrap-break-word');
    const values = region.querySelectorAll('dd');
    expect(values).toHaveLength(4);
    for (const value of values) expect(value).toHaveClass('wrap-break-word', 'min-w-0');
  });

  test('offers the round camera button only to those who may change the photo', async () => {
    const { unmount } = openPage(aPerson({ can: { ...aPerson().can, photo: true } }));
    const camera = await within(await banner()).findByRole('button', { name: 'Add photo' });
    expect(camera).toHaveClass('rounded-full');
    unmount();

    openPage(aPerson());
    const region = await banner();
    expect(within(region).queryByRole('button', { name: 'Add photo' })).not.toBeInTheDocument();
  });
});
