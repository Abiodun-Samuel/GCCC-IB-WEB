import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aMe, aPerson, someFollowUpStatuses } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

/** Opens a first timer's page as a Follow-up member, with an empty timeline. */
function openPage(overrides = {}) {
  const person = aPerson(overrides);
  server.use(
    http.get(`${API}/people/${person.id}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${person.id}/timeline`, () =>
      HttpResponse.json({ data: [], links: {}, meta: { next_cursor: null } }),
    ),
  );
  const list = person.membership === 'member' ? 'members' : 'first-timers';
  return renderWithApp({ route: `/dashboard/${list}/${person.id}`, session: aSession(), me: aMe('worker') });
}

const journey = () => screen.findByRole('region', { name: 'Journey' });

describe('a first timer’s journey on their page (design A, 2026-12-22)', () => {
  afterEach(() => vi.useRealTimers());

  test('shows the seven stages, the finished ones done and the current one marked', async () => {
    openPage({ journey_status: 'invited_back' });

    const card = await journey();
    expect(card).toHaveTextContent('Where Ada is on the way to becoming a member.');
    expect(card).toHaveTextContent('Stage 3 of 7');
    const stages = within(within(card).getByRole('list', { name: 'Stages' })).getAllByRole('listitem');
    expect(stages.map((stage) => stage.textContent)).toEqual([
      'Not contacted, done',
      'Contact made, done',
      'Invited back',
      'Second timer',
      'Third timer',
      'Fourth timer',
      'Fully integrated',
    ]);
    expect(stages[2]).toHaveAttribute('aria-current', 'step');
    expect(stages.filter((stage) => stage.hasAttribute('aria-current'))).toHaveLength(1);
    expect(card.querySelectorAll('[data-filled]')).toHaveLength(3);
    for (const segment of card.querySelectorAll('[data-filled]')) expect(segment).toHaveClass('bg-action');
  });

  test('the Journey card uses the church’s words for each stage', async () => {
    server.use(
      http.get(`${API}/follow-up/statuses`, () =>
        HttpResponse.json({ data: someFollowUpStatuses({ stages: { invited_back: { label: 'Invited to return' } } }) }),
      ),
    );
    openPage({ journey_status: 'invited_back' });

    const card = await journey();
    expect(await within(card).findByText('Invited to return', { selector: 'li *' })).toBeInTheDocument();
    expect(card).not.toHaveTextContent('Invited back');
  });

  test('a first timer with no known stage has no Journey card', async () => {
    const { unmount } = openPage({ journey_status: null });
    await screen.findByRole('region', { name: 'About' });
    expect(screen.queryByRole('region', { name: 'Journey' })).not.toBeInTheDocument();
    unmount();

    openPage({ journey_status: 'a_stage_the_church_does_not_have' });
    await screen.findByRole('region', { name: 'About' });
    expect(screen.queryByRole('region', { name: 'Journey' })).not.toBeInTheDocument();
  });

  test('a member has no Journey card', async () => {
    openPage({ membership: 'member', journey_status: 'fully_integrated', source: null });
    await screen.findByRole('region', { name: 'About' });
    expect(screen.queryByRole('region', { name: 'Journey' })).not.toBeInTheDocument();
  });

  test('a stopped first timer’s journey is paused', async () => {
    openPage({ journey_status: 'contact_made', stop_status: 'moved_away', stopped_at: '2026-11-20T10:00:00Z' });

    const card = await journey();
    expect(card).toHaveTextContent('Paused while their follow-up is stopped.');
    expect(card.querySelectorAll('[data-filled]')).toHaveLength(2);
    for (const segment of card.querySelectorAll('[data-filled]')) expect(segment).toHaveClass('bg-ink-subtle');
    expect(screen.getByRole('region', { name: 'Ada Okafor' })).toHaveTextContent('Moved away');
    expect(screen.getByRole('region', { name: 'About' })).toHaveTextContent('Stopped since20 Nov 2026');
  });

  test('shows the first visit and the two-week visit, due, overdue or done', async () => {
    // Monday 7 December 2026 in Lagos.
    vi.useFakeTimers({ now: new Date('2026-12-07T09:00:00Z'), toFake: ['Date'] });
    const first = openPage();
    let card = await journey();
    expect(card).toHaveTextContent('First visitNot yet');
    expect(card).not.toHaveTextContent('Two-week visit');
    first.unmount();

    const second = openPage({ first_visit_on: '2026-12-06', visit_due_on: '2026-12-20' });
    card = await journey();
    expect(card).toHaveTextContent('First visit6 Dec 2026');
    expect(card).toHaveTextContent('Two-week visitDue by 20 Dec 2026');
    expect(card).not.toHaveTextContent('Overdue');
    second.unmount();

    const third = openPage({ first_visit_on: '2026-11-21', visit_due_on: '2026-12-05' });
    card = await journey();
    // The word says it, not only the colour.
    expect(card).toHaveTextContent('Two-week visitOverdueDue by 5 Dec 2026');
    third.unmount();

    openPage({ first_visit_on: '2026-11-21', visit_due_on: null, visit_done_at: '2026-12-03T15:00:00Z' });
    card = await journey();
    expect(card).toHaveTextContent('Two-week visitDone on 3 Dec 2026');
  });
});
