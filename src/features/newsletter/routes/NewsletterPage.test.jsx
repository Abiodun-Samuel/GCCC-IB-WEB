import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aCopyCount, aMe, aNewsletterDraft, aNewsletterOverview, aNewsletterRow, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The dashboard's newsletters (owner, 2026-12-30, ADR 0067): admins and super admins.
const DRAFT = aNewsletterDraft({ id: 'N2' });
const SCHEDULED = aNewsletterRow({
  id: 'N3',
  subject: 'New year',
  status: 'scheduled',
  send_at: '2027-01-01T08:00:00Z',
  started_at: null,
  sent_at: null,
  audience: { groups: ['leaders', 'first_timers'], units: [{ id: 'U1', name: 'Choir' }, { id: 'U9', name: null }] },
  counts: aCopyCount(),
});
const SENT = aNewsletterRow({ id: 'N1' });

function serve({ rows = [DRAFT, SCHEDULED, SENT], overview = aNewsletterOverview() } = {}) {
  const seen = { filters: [], posts: [], deleted: null };
  server.use(
    http.get(`${API}/newsletters/overview`, () => HttpResponse.json({ data: overview })),
    http.get(`${API}/newsletters`, ({ request }) => {
      const status = new URL(request.url).searchParams.get('filter[status]');
      seen.filters.push(status);
      return HttpResponse.json(paginated(status ? rows.filter((row) => row.status === status) : rows));
    }),
    http.get(`${API}/newsletters/:id`, ({ params }) => HttpResponse.json({ data: { ...rows.find((row) => row.id === params.id), id: params.id, body_html: '<p>Hi</p>' } })),
    http.post(`${API}/newsletters/:id/:action`, ({ params }) => {
      seen.posts.push(`${params.id} ${params.action}`);
      if (params.action === 'duplicate') return HttpResponse.json({ data: aNewsletterDraft({ id: 'N9' }) }, { status: 201 });
      return HttpResponse.json({ data: aNewsletterDraft({ id: params.id }) });
    }),
    http.delete(`${API}/newsletters/:id`, ({ params }) => {
      seen.deleted = params.id;
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([]))),
  );
  return seen;
}

const open = (role = 'admin', route = '/dashboard/newsletter') => renderWithApp({ route, session: aSession(), me: aMe(role) });
const table = () => screen.findByRole('table', { name: 'Newsletters' });
const actionsFor = async (user, subject) => user.click(within(await table()).getByRole('button', { name: `Actions for ${subject}` }));

describe('NewsletterPage', () => {
  test('lists the newsletters, with where each is, how it went, and the numbers', async () => {
    serve();
    open();

    const rows = within(await table()).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));
    expect(rows[0].slice(0, 2)).toEqual(['January newsTo Subscribers', 'Draft']);
    expect(rows[1].slice(0, 3)).toEqual(['New yearTo Leaders, First timers, Choir and a deleted unit', 'Scheduled', 'Sends 1 Jan 2027, 9:00 am']);
    expect(rows[2].slice(3, 5)).toEqual(['3 of 3', '1']);
    expect(within(await table()).getByRole('link', { name: 'December news' })).toHaveAttribute('href', '/dashboard/newsletter/N1');

    const numbers = await screen.findByRole('list', { name: 'The newsletter’s numbers' });
    expect(within(numbers).getByText('120')).toBeInTheDocument();
    expect(within(numbers).getByText('100')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Write a newsletter' })).toHaveAttribute('href', '/dashboard/newsletter/new');
  });

  test('one meant for nobody yet says so', async () => {
    serve({ rows: [aNewsletterDraft({ audience: { groups: [], units: [] } })] });
    open();
    expect(within(await table()).getByText('Nobody chosen yet')).toBeInTheDocument();
  });

  test('shows only the drafts when asked', async () => {
    const seen = serve();
    const { user } = open();
    await table();
    await user.click(screen.getByRole('button', { name: /Show/ }));
    await user.click(await screen.findByRole('option', { name: 'Drafts' }));

    await waitFor(() => expect(seen.filters).toContain('draft'));
    await waitFor(async () => expect(within(await table()).queryByText('December news')).not.toBeInTheDocument());
  });

  test('a draft is deleted after asking', async () => {
    const seen = serve();
    const { user } = open();
    await actionsFor(user, 'January news');
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await user.click(within(await screen.findByRole('alertdialog', { name: 'Delete “January news”?' })).getByRole('button', { name: 'Delete draft' }));

    await waitFor(() => expect(seen.deleted).toBe('N2'));
    expect(await screen.findByText('Draft deleted')).toBeInTheDocument();
  });

  test('a scheduled one goes back to a draft after asking', async () => {
    const seen = serve();
    const { user } = open();
    await actionsFor(user, 'New year');
    await user.click(await screen.findByRole('menuitem', { name: 'Back to a draft' }));
    await user.click(within(await screen.findByRole('alertdialog', { name: 'Take “New year” back to a draft?' })).getByRole('button', { name: 'Back to a draft' }));

    await waitFor(() => expect(seen.posts).toEqual(['N3 cancel']));
    expect(await screen.findByText('It’s a draft again')).toBeInTheDocument();
  });

  test('a sent one starts a new draft', async () => {
    const seen = serve();
    const { user, router } = open();
    await actionsFor(user, 'December news');
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/newsletter/N9'));
    expect(seen.posts).toEqual(['N1 duplicate']);
  });

  test('with no mailbox yet, it says newsletters can’t go, and where to add it', async () => {
    serve({ rows: [], overview: aNewsletterOverview({ mailbox: { ready: false, address: null } }) });
    open('super_admin');

    const strip = await screen.findByRole('region', { name: 'Newsletters can’t go out yet' });
    expect(within(strip).getByRole('link', { name: 'Add the mailbox' })).toHaveAttribute('href', '/dashboard/newsletter?tab=settings');
    expect(await screen.findByText('No newsletters yet')).toBeInTheDocument();
  });

  test('an admin is told a super admin adds the mailbox', async () => {
    serve({ overview: aNewsletterOverview({ mailbox: { ready: false, address: null } }) });
    open('admin');

    const strip = await screen.findByRole('region', { name: 'Newsletters can’t go out yet' });
    expect(within(strip).getByText(/A super admin/)).toBeInTheDocument();
    expect(within(strip).queryByRole('link')).not.toBeInTheDocument();
  });

  test('says when the mailbox is refusing everything', async () => {
    serve({ overview: aNewsletterOverview({ mailbox: { on_hold: true } }) });
    open();
    expect(await screen.findByRole('region', { name: 'Newsletters are on hold' })).toBeInTheDocument();
  });

  test('when it can’t load, it says so and can be asked again', async () => {
    serve();
    server.use(http.get(`${API}/newsletters`, () => HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 })));
    open();
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test('a member can’t open it', async () => {
    serve();
    open('worker');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Newsletter' })).not.toBeInTheDocument());
    expect(screen.queryByRole('table', { name: 'Newsletters' })).not.toBeInTheDocument();
  });
});
