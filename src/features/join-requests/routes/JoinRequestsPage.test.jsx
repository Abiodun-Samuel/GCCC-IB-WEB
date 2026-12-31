import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe, anAccount, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const LINK = 'https://followup.example/join/abc123';
const ADA = anAccount({ id: 'P1', status: 'pending', last_sign_in_at: null });
const BAYO = anAccount({
  id: 'P2',
  name: 'Bayo Ade',
  email: 'bayo@example.com',
  gender: 'male',
  status: 'pending',
});

/**
 * Serves the waiting list (people leave it when approved or declined) and
 * the join link. Returns what the approve, reject and replace calls saw.
 */
function serve({ waiting = [ADA, BAYO] } = {}) {
  let list = [...waiting];
  const seen = { approve: null, rejected: [], replaced: 0 };
  server.use(
    http.get(`${API}/join-requests`, () => HttpResponse.json(paginated(list))),
    http.get(`${API}/church/join-link`, () =>
      HttpResponse.json({ data: { url: LINK, replaced_at: '2026-11-20T10:00:00Z' } }),
    ),
    http.post(`${API}/church/join-link`, () => {
      seen.replaced += 1;
      return HttpResponse.json({ data: { url: `${LINK}-new`, replaced_at: '2026-11-30T10:00:00Z' } });
    }),
    http.post(`${API}/join-requests/:id/approve`, async ({ params, request }) => {
      seen.approve = { id: params.id, body: await request.json() };
      const person = list.find((p) => p.id === params.id);
      list = list.filter((p) => p.id !== params.id);
      return HttpResponse.json({ data: { ...person, status: 'active' } });
    }),
    http.post(`${API}/join-requests/:id/reject`, async ({ params, request }) => {
      seen.rejected.push({ id: params.id, body: await request.json() });
      list = list.filter((p) => p.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return seen;
}

const open = (me = aMe('admin')) =>
  renderWithApp({ route: '/dashboard/join-requests', session: aSession(), me });

const rowOf = async (name) => {
  const table = await screen.findByRole('table', { name: 'Waiting for approval' });
  return within(table)
    .getAllByRole('row')
    .find((row) => row.textContent.includes(name));
};

describe('JoinRequestsPage', () => {
  test('lists who is waiting', async () => {
    serve();
    open();

    const row = await rowOf('Ada Obi');
    expect(
      screen.getByText('People who asked to join with your link. Approve or turn down each one.'),
    ).toBeInTheDocument();
    expect(row).toHaveTextContent('ada@example.com');
    expect(await rowOf('Bayo Ade')).toBeDefined();
  });

  test('Join link and Waiting for approval are named cards, by their icons', async () => {
    serve();
    open();

    const link = await screen.findByRole('region', { name: 'Join link' });
    expect(within(link).getByRole('heading', { level: 2, name: 'Join link' })).toBeInTheDocument();
    expect(link.querySelector('.bg-primary-100')).not.toBeNull();
    const waiting = screen.getByRole('region', { name: 'Waiting for approval' });
    expect(
      within(waiting).getByRole('heading', { level: 2, name: 'Waiting for approval' }),
    ).toBeInTheDocument();
    expect(waiting.querySelector('.bg-primary-100')).not.toBeNull();
  });

  test('shows each person (avatar, name, email), phone, gender and when they asked', async () => {
    serve();
    open();

    const row = await rowOf('Bayo Ade');
    const table = screen.getByRole('table', { name: 'Waiting for approval' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Person', 'Phone', 'Gender', 'Asked', 'Actions']);
    expect(row.querySelector('[data-initials="BA"]')).not.toBeNull();
    expect(row).toHaveTextContent('bayo@example.com');
    expect(row).toHaveTextContent('0803 123 4567');
    expect(row).toHaveTextContent('Male');
    expect(within(row).getByTitle('1 Nov 2026, 10:00 am')).toBeInTheDocument();
  });

  test('with no one waiting, says so', async () => {
    serve({ waiting: [] });
    open();

    expect(
      await screen.findByRole('heading', { name: 'No one is waiting for approval.' }),
    ).toBeInTheDocument();
  });

  test('an admin approves as a Member only, with no team; the row goes and a toast confirms (phase A)', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await rowOf('Ada Obi')).getByRole('button', { name: 'Approve' }));
    const dialog = await screen.findByRole('dialog', { name: 'Approve Ada Obi' });
    expect(within(dialog).queryByRole('button', { name: /Team/ })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Role/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Member']);
    await user.click(screen.getByRole('option', { name: 'Member' }));
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }));

    expect(await screen.findByText('Ada Obi approved. We’ve emailed them.')).toBeInTheDocument();
    expect(seen.approve).toEqual({ id: 'P1', body: { role: 'worker' } });
    await waitFor(() =>
      expect(within(screen.getByRole('main')).queryByText('ada@example.com')).not.toBeInTheDocument(),
    );
  });

  test('a super admin can approve someone as Super admin, Admin or Member (phase A)', async () => {
    const seen = serve();
    const { user } = open(aMe('super_admin'));

    await user.click(within(await rowOf('Ada Obi')).getByRole('button', { name: 'Approve' }));
    const dialog = await screen.findByRole('dialog', { name: 'Approve Ada Obi' });
    await user.click(within(dialog).getByRole('button', { name: /Role/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Super admin',
      'Admin',
      'Member',
    ]);
    await user.click(screen.getByRole('option', { name: 'Admin' }));
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(seen.approve).toEqual({ id: 'P1', body: { role: 'admin' } }));
  });

  test('a new joiner is approved as a Member unless the admin picks otherwise', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await rowOf('Ada Obi')).getByRole('button', { name: 'Approve' }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Approve Ada Obi' })).getByRole('button', {
        name: 'Approve',
      }),
    );

    await waitFor(() => expect(seen.approve).toEqual({ id: 'P1', body: { role: 'worker' } }));
  });

  test('join requests are the admin’s: a Follow-up leader can’t open them (ADR 0022)', async () => {
    serve();
    open(aFollowUpLeader());

    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
  });

  test('declining asks first, with an optional reason for the email, then removes the request', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await rowOf('Ada Obi')).getByRole('button', { name: 'Decline' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Decline Ada Obi?' });
    expect(dialog).toHaveTextContent('Their request will be deleted, and we’ll email them to say so.');
    const reason = within(dialog).getByRole('textbox', { name: 'Reason (optional)' });
    expect(reason).toHaveAccessibleDescription('It goes in the email to them, in your words.');
    await user.type(reason, '  Please ask your team lead first. ');
    await user.click(within(dialog).getByRole('button', { name: 'Decline' }));

    expect(
      await screen.findByText('Ada Obi’s request was declined. We’ve emailed them.'),
    ).toBeInTheDocument();
    expect(seen.rejected).toEqual([{ id: 'P1', body: { reason: 'Please ask your team lead first.' } }]);
    await waitFor(() =>
      expect(within(screen.getByRole('main')).queryByText('ada@example.com')).not.toBeInTheDocument(),
    );
  });
});

test('declining without a reason sends none', async () => {
  const seen = serve();
  const { user } = open();

  await user.click(within(await rowOf('Ada Obi')).getByRole('button', { name: 'Decline' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Decline' }));

  await waitFor(() => expect(seen.rejected).toEqual([{ id: 'P1', body: { reason: null } }]));
});

describe('JoinLinkCard', () => {
  test('shows the link read-only, and Copy link copies it', async () => {
    serve();
    const { user } = open();

    const input = await screen.findByRole('textbox', { name: 'Join link' });
    expect(input).toHaveValue(LINK);
    expect(input).toHaveAttribute('readonly');

    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(LINK);
  });

  test('an admin can replace the link after a warning', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Replace link' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Replace the join link?' });
    expect(dialog).toHaveTextContent('The current link will stop working at once.');
    await user.click(within(dialog).getByRole('button', { name: 'Replace link' }));

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Join link' })).toHaveValue(`${LINK}-new`));
    expect(seen.replaced).toBe(1);
  });
});
