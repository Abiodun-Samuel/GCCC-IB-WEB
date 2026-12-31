import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFormResponsePage, aFormResponseRow, aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The website's forms (owner, 2026-12-11, item 7), for admins and whoever is chosen for a kind (phase Q).
const FIRST = { timeout: 10_000 };
const ADMIN = { session: aSession(), me: aMe('admin') };
const readerOf = (...kinds) => ({ session: aSession(), me: aMe('worker', { access: { form_kinds: kinds } }) });

const TESTIMONY = aFormResponseRow({
  id: '01JFORM0000000000000000002',
  kind: 'testimony',
  name: 'Bisi Ade',
  first_name: 'Bisi',
  last_name: 'Ade',
  excerpt: 'God healed my mother.',
  wants_to_share: true,
});

/** Answers each search with these rows, keeping each body sent. */
const listing = (rows = [aFormResponseRow(), TESTIMONY], open = { question: 0, prayer: 1, testimony: 1 }) => {
  const searches = [];
  server.use(
    http.post(`${API}/form-responses/search`, async ({ request }) => {
      searches.push(await request.json());
      return HttpResponse.json(aFormResponsePage(rows, open));
    }),
  );
  return searches;
};

describe('FormResponsesPage', () => {
  test('lists the open forms, each with its sender, phone, form, words and state', async () => {
    const searches = listing();
    renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });

    const table = await screen.findByRole('table', { name: 'Form responses' }, FIRST);
    const [ada, bisi] = within(table).getAllByRole('row').slice(1);
    expect(within(ada).getByRole('link', { name: 'Ada Okafor' })).toHaveAttribute('href', '/dashboard/form-responses/01JFORM0000000000000000001');
    expect(within(ada).getByText('0803 123 4567')).toBeInTheDocument();
    expect(within(ada).getByText('Prayer request')).toBeInTheDocument();
    expect(within(ada).getByText('Please pray for my exams.')).toBeInTheDocument();
    expect(within(ada).getByText('Open')).toBeInTheDocument();
    expect(within(bisi).getByText('Would share it')).toBeInTheDocument();
    expect(searches[0]).toMatchObject({ filter: { status: 'open' }, page: 1 });
  });

  test('contact messages have a tab of their own, each row with its sender’s email, subject and words (ADR 0066)', async () => {
    const searches = listing(
      [aFormResponseRow({ kind: 'contact', phone: null, email: 'ada@example.com', subject: 'Visiting on Sunday', excerpt: 'Is there parking?' })],
      { question: 0, prayer: 0, testimony: 0, contact: 1 },
    );
    const { user } = renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });

    const tabs = await screen.findByRole('tablist', { name: 'Form responses' }, FIRST);
    await user.click(await within(tabs).findByRole('tab', { name: 'Messages, 1 open' }, FIRST));
    await waitFor(() => expect(searches.at(-1)).toMatchObject({ filter: { kind: 'contact' } }));

    const row = within(await screen.findByRole('table', { name: 'Form responses' })).getAllByRole('row')[1];
    for (const words of ['ada@example.com', 'Message', 'Visiting on Sunday', 'Is there parking?']) {
      expect(within(row).getAllByText(words).length).toBeGreaterThan(0);
    }
    expect(screen.getByText('Prayer requests, questions, testimonies and messages sent from the website. Please keep them private.')).toBeInTheDocument();
  });

  test('a tab for each form shows how many are open, and narrows the list to it', async () => {
    const searches = listing();
    const { user, router } = renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });

    const tabs = await screen.findByRole('tablist', { name: 'Form responses' }, FIRST);
    await user.click(await within(tabs).findByRole('tab', { name: 'Testimonies, 1 open' }, FIRST));

    await waitFor(() => expect(searches.at(-1)).toMatchObject({ filter: { kind: 'testimony' } }));
    expect(router.state.location.search).toBe('?kind=testimony');
  });

  test('a name or phone is searched in the body, never the address', async () => {
    const searches = listing();
    const { user, router } = renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });
    await screen.findByRole('table', { name: 'Form responses' }, FIRST);

    await user.type(screen.getByRole('searchbox', { name: 'Search forms' }), 'Ada');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(searches.at(-1)).toMatchObject({ search: 'Ada' }));
    expect(router.state.location.search).not.toContain('Ada');
  });

  test('ticked forms are marked done, opened again or deleted together', async () => {
    listing();
    const sent = [];
    server.use(
      http.post(`${API}/form-responses/status`, async ({ request }) => {
        sent.push(['status', await request.json()]);
        return HttpResponse.json({ data: { updated: 2 } });
      }),
      http.post(`${API}/form-responses/delete`, async ({ request }) => {
        sent.push(['delete', await request.json()]);
        return HttpResponse.json({ data: { deleted: 2 } });
      }),
    );
    const { user } = renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });
    await screen.findByRole('table', { name: 'Form responses' }, FIRST);

    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    await user.click(screen.getByRole('button', { name: 'Mark as done' }));
    await waitFor(() => expect(sent).toHaveLength(1));
    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete 2 forms' }));

    await waitFor(() => expect(sent).toHaveLength(2));
    const ids = ['01JFORM0000000000000000001', '01JFORM0000000000000000002'];
    expect(sent).toEqual([
      ['status', { ids, status: 'done' }],
      ['delete', { ids }],
    ]);
  });

  test('says when nothing has come in yet', async () => {
    listing([], { question: 0, prayer: 0, testimony: 0 });
    renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });

    expect(await screen.findByRole('heading', { name: 'No forms here' }, FIRST)).toBeInTheDocument();
  });

  test('while it loads, the table’s own columns stand in', async () => {
    server.use(http.post(`${API}/form-responses/search`, () => new Promise(() => {})));
    renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });

    const loading = await screen.findByTestId('table-skeleton', {}, FIRST);
    expect(within(loading).getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent)).toEqual([
      'Select',
      'From',
      'Form',
      'Message',
      'Sent',
      'Status',
      'Actions',
    ]);
  });

  test('admins are shown where to choose who is told of each form', async () => {
    listing();
    renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });
    expect(await screen.findByRole('link', { name: 'Choose who is told' }, FIRST)).toHaveAttribute('href', '/dashboard/settings/notifications');
  });

  test('someone chosen for two kinds gets a tab for each of those only', async () => {
    listing([aFormResponseRow(), TESTIMONY], { prayer: 1, testimony: 1 });
    renderWithApp({ route: '/dashboard/form-responses?kind=question', ...readerOf('prayer', 'testimony') });

    const tabs = await screen.findByRole('tablist', { name: 'Form responses' }, FIRST);
    await within(tabs).findByRole('tab', { name: 'Testimonies, 1 open' }, FIRST);
    expect(within(tabs).getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'All',
      expect.stringContaining('Prayer requests'),
      expect.stringContaining('Testimonies'),
    ]);
    // A kind that isn't theirs in the address is every kind they have.
    expect(within(tabs).getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
  });

  test('someone chosen for one kind sees its list without tabs, and can finish but not delete', async () => {
    const searches = listing([aFormResponseRow()], { prayer: 1 });
    const { user } = renderWithApp({ route: '/dashboard/form-responses', ...readerOf('prayer') });

    await screen.findByRole('table', { name: 'Form responses' }, FIRST);
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByText(/^Prayer requests sent from the website\./)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Choose who is told' })).not.toBeInTheDocument();
    expect(searches[0].filter.kind).toBeUndefined();

    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    expect(screen.getByRole('button', { name: 'Mark as done' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Actions for Ada Okafor/ }));
    expect(await screen.findByRole('menuitem', { name: 'Mark as done' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument();
  });

  test('testimony readers get the share filter without choosing a tab', async () => {
    listing([TESTIMONY], { testimony: 1 });
    renderWithApp({ route: '/dashboard/form-responses', ...readerOf('testimony') });
    await screen.findByRole('table', { name: 'Form responses' }, FIRST);
    expect(screen.getByRole('button', { name: /Sharing/ })).toBeInTheDocument();
  });

  test('someone chosen for none can’t open it', async () => {
    const searches = listing();
    renderWithApp({ route: '/dashboard/form-responses', ...readerOf() });
    expect(await screen.findByRole('heading', { level: 1, name: 'You don’t have access to this page' }, FIRST)).toBeInTheDocument();
    expect(searches).toEqual([]);
  });

  test('a search stays in its box, and in the list, when another tab is chosen', async () => {
    const searches = listing();
    const { user } = renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });
    await screen.findByRole('table', { name: 'Form responses' }, FIRST);

    await user.type(screen.getByRole('searchbox', { name: 'Search forms' }), 'Okafor');
    await user.click(screen.getByRole('button', { name: 'Search', exact: true }));
    await user.click(screen.getByRole('tab', { name: /^Testimonies/ }));

    await waitFor(() => expect(searches.at(-1)).toMatchObject({ search: 'Okafor', filter: { kind: 'testimony' } }));
    expect(screen.getByRole('searchbox', { name: 'Search forms' })).toHaveValue('Okafor');
  });

  test('when deleting fails, it says so', async () => {
    listing();
    server.use(http.post(`${API}/form-responses/delete`, () => HttpResponse.json({ message: 'Server error.' }, { status: 500 })));
    const { user } = renderWithApp({ route: '/dashboard/form-responses', ...ADMIN });
    await screen.findByRole('table', { name: 'Form responses' }, FIRST);

    await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete 2 forms' }));

    expect(await screen.findByText('Server error.', { selector: '[data-tone="error"] p' })).toBeInTheDocument();
  });

  test('a page left empty (its forms all marked done) goes back to the last page with any', async () => {
    const searches = [];
    server.use(
      http.post(`${API}/form-responses/search`, async ({ request }) => {
        const body = await request.json();
        searches.push(body);
        const page = aFormResponsePage(body.page === 2 ? [] : [aFormResponseRow()]);
        page.meta = { ...page.meta, current_page: body.page, last_page: 1 };
        return HttpResponse.json(page);
      }),
    );
    renderWithApp({ route: '/dashboard/form-responses?page=2', ...ADMIN });

    await waitFor(() => expect(searches.at(-1)).toMatchObject({ page: 1 }), FIRST);
    expect(await screen.findByRole('table', { name: 'Form responses' }, FIRST)).toBeInTheDocument();
  });
});
