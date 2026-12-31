import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { aMe, aNewsletterOverview, aSubscriber, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { saveFile } from '@/lib/files/saveFile';

vi.mock('@/lib/files/saveFile', () => ({ saveFile: vi.fn() }));

// The newsletter's subscribers (ADR 0067): admins and super admins.
const ADA = aSubscriber({ id: 'S1' });
const BEN = aSubscriber({ id: 'S2', first_name: null, email: 'ben@example.com', status: 'unsubscribed', source: 'added', unsubscribed_at: '2026-12-20T09:00:00Z' });
const CHI = aSubscriber({ id: 'S3', first_name: 'Chi', email: 'chi@example.com', bounced_at: '2026-12-28T09:00:00Z' });
const COUNTS = { subscribed: 120, pending: 4, unsubscribed: 6, bounced: 1 };

function serve({ rows = [ADA, BEN], onChange } = {}) {
  const seen = { searches: [], acts: [], added: null };
  server.use(
    http.get(`${API}/newsletters/overview`, () => HttpResponse.json({ data: aNewsletterOverview() })),
    http.post(`${API}/newsletter-subscribers/search`, async ({ request }) => {
      seen.searches.push(await request.json());
      const page = paginated(rows, { per_page: 25 });
      return HttpResponse.json({ ...page, meta: { ...page.meta, counts: COUNTS } });
    }),
    http.post(`${API}/newsletter-subscribers/unsubscribe`, async ({ request }) => {
      seen.acts.push(['unsubscribe', (await request.json()).ids]);
      return HttpResponse.json({ data: { updated: 1 } });
    }),
    http.post(`${API}/newsletter-subscribers/delete`, async ({ request }) => {
      const { ids } = await request.json();
      seen.acts.push(['delete', ids]);
      return HttpResponse.json({ data: { deleted: ids.length } });
    }),
    http.get(`${API}/newsletter-subscribers/export`, ({ request }) => {
      seen.acts.push(['export', new URL(request.url).search]);
      return new HttpResponse(new Blob(['x']));
    }),
    http.patch(`${API}/newsletter-subscribers/:id`, async ({ request, params }) => {
      const body = await request.json();
      seen.acts.push(['change', params.id, body]);
      return onChange?.() ?? HttpResponse.json({ data: { ...rows.find((row) => row.id === params.id), ...body } });
    }),
    http.post(`${API}/newsletter-subscribers/:id/email-retry`, ({ params }) => {
      seen.acts.push(['retry', params.id]);
      return HttpResponse.json({ data: { ...CHI, bounced_at: null } });
    }),
    http.post(`${API}/newsletter-subscribers`, async ({ request }) => {
      seen.added = await request.json();
      return HttpResponse.json({ data: { added: 1, already: 1, unsubscribed: 1, left_out: 0 } });
    }),
    http.post(`${API}/messages/email-list`, () =>
      HttpResponse.json({
        data: {
          emails: ['new@example.com', 'ada@example.com', 'ben@example.com'].map((email) => ({ email, first_name: null, person: null, skip_reason: null })),
          problems: [],
          problem_count: 0,
          repeated: 0,
        },
      }),
    ),
  );
  return seen;
}

const TAB = '/dashboard/newsletter?tab=subscribers';
const open = (route = TAB) => renderWithApp({ route, session: aSession(), me: aMe('admin') });
const table = () => screen.findByRole('table', { name: 'Subscribers' });

describe('the newsletter’s subscribers', () => {
  test('lists them, with how they joined, and draws the growth', async () => {
    const seen = serve();
    open();

    const rows = within(await table()).getAllByRole('row').slice(1);
    expect(within(rows[0]).getByText('ada@example.com')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Subscribed')).toBeInTheDocument();
    expect(within(rows[0]).getByText('The website')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Unsubscribed')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Added by an admin')).toBeInTheDocument();
    expect(await screen.findByRole('figure', { name: 'Joined and left each month' })).toBeInTheDocument();
    expect(seen.searches[0]).toEqual({ filter: {}, search: null, page: 1 });
  });

  test('searches in the request’s body, never the address, and filters', async () => {
    const seen = serve();
    const { user, router } = open();
    await table();
    await user.type(screen.getByRole('searchbox', { name: 'Search subscribers' }), 'ada@example.com{Enter}');
    await waitFor(() => expect(seen.searches.at(-1)).toEqual({ filter: {}, search: 'ada@example.com', page: 1 }));
    expect(router.state.location.search).toBe('?tab=subscribers');

    await user.click(screen.getByRole('button', { name: /Status/ }));
    await user.click(await screen.findByRole('option', { name: 'Not confirmed' }));
    await waitFor(() => expect(seen.searches.at(-1)).toEqual({ filter: { status: 'pending' }, search: 'ada@example.com', page: 1 }));
  });

  test('unsubscribes one after asking; one who left already has nothing to stop', async () => {
    const seen = serve();
    const { user } = open();
    await user.click(within(await table()).getByRole('button', { name: 'Actions for ada@example.com' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Unsubscribe' }));
    await user.click(within(await screen.findByRole('alertdialog', { name: 'Unsubscribe 1 person?' })).getByRole('button', { name: 'Unsubscribe' }));
    await waitFor(() => expect(seen.acts).toEqual([['unsubscribe', ['S1']]]));
    expect(await screen.findByText('1 person unsubscribed.')).toBeInTheDocument();

    await user.click(within(await table()).getByRole('button', { name: 'Actions for ben@example.com' }));
    expect(await screen.findByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Unsubscribe' })).not.toBeInTheDocument();
  });

  /** Opens a row's Edit. */
  const edit = async (user, email) => {
    await user.click(within(await table()).getByRole('button', { name: `Actions for ${email}` }));
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    return within(await screen.findByRole('dialog', { name: 'Edit subscriber' }));
  };
  const retype = async (user, field, words) => {
    await user.clear(field);
    await user.type(field, words);
  };

  test('puts one’s first name right (owner, 2026-12-31)', async () => {
    const seen = serve();
    const { user } = open();
    const form = await edit(user, 'ada@example.com');
    await retype(user, form.getByLabelText(/First name/), 'Adaeze');
    expect(form.queryByRole('checkbox')).not.toBeInTheDocument();
    await user.click(form.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(seen.acts).toEqual([['change', 'S1', { first_name: 'Adaeze' }]]));
    expect(await screen.findByText('Details saved.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('changes one’s address only once it’s said to be the same person’s', async () => {
    const seen = serve();
    const { user } = open();
    const form = await edit(user, 'ada@example.com');
    await retype(user, form.getByLabelText('Email address'), 'ada.obi@example.com');
    await user.click(form.getByRole('button', { name: 'Save' }));
    expect(await form.findByText('Confirm it’s the same person’s address.')).toBeInTheDocument();
    expect(seen.acts).toEqual([]);

    await user.click(form.getByRole('checkbox', { name: 'This address belongs to the same person' }));
    await user.click(form.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(seen.acts).toEqual([['change', 'S1', { first_name: 'Ada', email: 'ada.obi@example.com', same_person: true }]]));
  });

  test('says why an address is refused, beside it', async () => {
    serve({ onChange: () => HttpResponse.json({ message: 'Invalid.', code: 'validation_failed', errors: { email: ['That address is on the list already.'] } }, { status: 422 }) });
    const { user } = open();
    const form = await edit(user, 'ada@example.com');
    await retype(user, form.getByLabelText('Email address'), 'ben@example.com');
    await user.click(form.getByRole('checkbox', { name: 'This address belongs to the same person' }));
    await user.click(form.getByRole('button', { name: 'Save' }));
    expect(await form.findByText('That address is on the list already.')).toBeInTheDocument();
  });

  test('one who left keeps their address, and it says why', async () => {
    const seen = serve();
    const { user } = open();
    const form = await edit(user, 'ben@example.com');
    expect(form.queryByLabelText('Email address')).not.toBeInTheDocument();
    expect(form.getByText('Only someone subscribed can have their address changed. If this one is wrong, they can join again on the website.')).toBeInTheDocument();
    await user.type(form.getByLabelText(/First name/), 'Ben');
    await user.click(form.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(seen.acts).toEqual([['change', 'S2', { first_name: 'Ben' }]]));
  });

  test('marks an address that doesn’t work, finds them all, and tries one again (ADR 0069)', async () => {
    const seen = serve({ rows: [ADA, CHI] });
    const { user } = open();
    const rows = within(await table()).getAllByRole('row').slice(1);
    expect(within(rows[1]).getByText('Address doesn’t work')).toBeInTheDocument();
    expect(within(rows[0]).queryByText('Address doesn’t work')).not.toBeInTheDocument();

    await user.click(within(rows[1]).getByRole('button', { name: 'Actions for chi@example.com' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Try this address again' }));
    await waitFor(() => expect(seen.acts).toEqual([['retry', 'S3']]));
    expect(await screen.findByText('Emails will go to chi@example.com again.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Status/ }));
    await user.click(await screen.findByRole('option', { name: 'Address doesn’t work' }));
    await waitFor(() => expect(seen.searches.at(-1)).toEqual({ filter: { bounced: true }, search: null, page: 1 }));
    await user.click(screen.getByRole('button', { name: 'Download' }));
    await waitFor(() => expect(seen.acts.at(-1)).toEqual(['export', `?${new URLSearchParams({ 'filter[bounced]': '1' })}`]));

    await user.click(within(await table()).getByRole('button', { name: 'Actions for ada@example.com' }));
    await screen.findByRole('menuitem', { name: 'Edit' });
    expect(screen.queryByRole('menuitem', { name: 'Try this address again' })).not.toBeInTheDocument();
  });

  test('deletes everyone ticked after asking', async () => {
    const seen = serve();
    const { user } = open();
    await user.click(within(await table()).getByRole('checkbox', { name: 'Select ada@example.com' }));
    await user.click(within(await table()).getByRole('checkbox', { name: 'Select ben@example.com' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const check = await screen.findByRole('alertdialog', { name: 'Delete 2 people?' });
    // Being unsubscribed is what keeps them out of a newsletter to a group they're in.
    expect(check).toHaveTextContent('a newsletter to a group they’re in would reach them again');
    await user.click(within(check).getByRole('button', { name: 'Delete 2 people' }));

    await waitFor(() => expect(seen.acts).toEqual([['delete', ['S1', 'S2']]]));
    expect(await screen.findByText('2 people deleted.')).toBeInTheDocument();
  });

  test('downloads the list it shows', async () => {
    const seen = serve();
    const { user } = open(`${TAB}&status=subscribed`);
    await table();
    await user.click(screen.getByRole('button', { name: 'Download' }));
    await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.anything(), 'Newsletter subscribers.xlsx'));
    expect(seen.acts).toEqual([['export', `?${new URLSearchParams({ 'filter[status]': 'subscribed' })}`]]);
  });

  test('with nobody yet, it says how people join', async () => {
    serve({ rows: [] });
    open();
    expect(await screen.findByText('Nobody here yet')).toBeInTheDocument();
  });

  test('adds people from what’s typed or a file, once an admin says they agreed, and says what came of each', async () => {
    const seen = serve();
    const { user, router } = open('/dashboard/newsletter/subscribers/new');
    await user.click(await screen.findByRole('textbox', { name: 'Email addresses' }));
    await user.paste('new@example.com ada@example.com ben@example.com');
    await user.click(screen.getByRole('button', { name: 'Add to the list' }));
    await screen.findByText('3 addresses added.');

    await user.click(screen.getByRole('button', { name: 'Add to the newsletter' }));
    expect(await screen.findByText('Confirm everyone on this list agreed to be emailed.')).toBeInTheDocument();
    expect(seen.added).toBeNull();

    await user.click(screen.getByRole('checkbox', { name: 'All 3 people on this list agreed to get the newsletter' }));
    await user.click(screen.getByRole('button', { name: 'Add to the newsletter' }));
    await waitFor(() =>
      expect(seen.added).toEqual({ emails: ['new@example.com', 'ada@example.com', 'ben@example.com'].map((email) => ({ email, first_name: null })), consent: true }),
    );
    expect(await screen.findByText('1 person added. 1 was subscribed already. 1 unsubscribed before, so only they can join again.')).toBeInTheDocument();
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/newsletter'));
  });
});
