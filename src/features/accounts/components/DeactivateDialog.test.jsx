import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anAccount, aPerson, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ID = '01JACCOUNT0000000000000002';
const BOLA = anAccount({ id: ID, name: 'Bola K', role: 'worker', status: 'active', open_people_count: 2 });
/** Bola as a member: her sign-in page is under hers on Members (phase O). */
const PERSON_ID = '01JPERSONBOLA0000000000000';
const PERSON = aPerson({
  id: PERSON_ID,
  name: 'Bola K',
  membership: 'member',
  journey_status: null,
  source: null,
  has_account: true,
  account: { id: ID, role: 'worker', status: 'active', last_sign_in_at: null },
});

/** Serves the account page and the account picker; records what deactivation was sent. */
const serve = (account = BOLA, answer = () => HttpResponse.json({ data: { ...account, status: 'deactivated', open_people_count: 0 } })) => {
  const seen = { body: undefined };
  server.use(
    http.get(`${API}/accounts/${ID}`, () => HttpResponse.json({ data: account })),
    http.get(`${API}/accounts`, () =>
      HttpResponse.json(
        paginated([
          anAccount({ id: 'U1', name: 'Ada Obi', role: 'admin' }),
          account,
          anAccount({ id: 'U4', name: 'Chidi Eze', role: 'worker' }),
          anAccount({ id: 'U5', name: 'Uche Usher', role: 'worker', in_follow_up: false }),
        ]),
      ),
    ),
    http.post(`${API}/accounts/${ID}/deactivate`, async ({ request }) => {
      seen.body = await request.json().catch(() => null);
      return answer(seen.body);
    }),
  );
  return seen;
};

const open = () => {
  server.use(http.get(`${API}/people/${PERSON_ID}`, () => HttpResponse.json({ data: PERSON })));
  return renderWithApp({ route: `/dashboard/members/${PERSON_ID}/account`, session: aSession(), me: aMe('admin') });
};

async function startDeactivating(user) {
  await user.click(await screen.findByRole('button', { name: 'Deactivate' }));
  return screen.findByRole('alertdialog', { name: 'Deactivate Bola K?' });
}

describe('deactivating an account that has people', () => {
  test('asks who takes over when the account has open people', async () => {
    serve();
    const { user } = open();

    const dialog = await startDeactivating(user);
    expect(dialog).toHaveTextContent('Bola K has 2 open people. Choose who takes them over.');
    expect(within(dialog).getByRole('radio', { name: 'Hand them to one person' })).toBeChecked();
    expect(within(dialog).getByRole('radio', { name: 'Share them across everyone who gets new first timers' })).toBeInTheDocument();
  });

  test('sends hand_people_to for one person, choosing from the Follow-up unit’s active members other than them (ADR 0022)', async () => {
    const seen = serve();
    const { user } = open();

    const dialog = await startDeactivating(user);
    await user.click(within(dialog).getByRole('button', { name: /Hand them to/ }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['Ada Obi', 'Chidi Eze']);
    await user.click(screen.getByRole('option', { name: 'Chidi Eze' }));
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    await waitFor(() => expect(seen.body).toEqual({ hand_people_to: 'U4' }));
    expect(await screen.findByText('Bola K deactivated. Their 2 people were handed over.')).toBeInTheDocument();
  });

  test('needs someone chosen before handing them to one person', async () => {
    const seen = serve();
    const { user } = open();

    const dialog = await startDeactivating(user);
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    expect(await within(dialog).findByText('Choose who takes them over.')).toBeInTheDocument();
    expect(seen.body).toBeUndefined();
  });

  test('sends share_people for sharing', async () => {
    const seen = serve();
    const { user } = open();

    const dialog = await startDeactivating(user);
    await user.click(within(dialog).getByRole('radio', { name: 'Share them across everyone who gets new first timers' }));
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    await waitFor(() => expect(seen.body).toEqual({ share_people: true }));
  });

  test('shows the API’s 422 message', async () => {
    serve(BOLA, () =>
      HttpResponse.json(
        {
          message: 'Check the form.',
          code: 'validation_failed',
          errors: { share_people: ['No workers receive new first timers. Choose one person instead.'] },
        },
        { status: 422 },
      ),
    );
    const { user } = open();

    const dialog = await startDeactivating(user);
    await user.click(within(dialog).getByRole('radio', { name: 'Share them across everyone who gets new first timers' }));
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    expect(await within(dialog).findByText('No workers receive new first timers. Choose one person instead.')).toBeInTheDocument();
  });

  test('stays a simple confirm with no people', async () => {
    const seen = serve({ ...BOLA, open_people_count: 0 });
    const { user } = open();

    const dialog = await startDeactivating(user);
    expect(within(dialog).queryByRole('radio')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    await waitFor(() => expect(seen.body).toBeNull());
  });

  test('falls back to the handover dialog when the count was out of date', async () => {
    let loads = 0;
    server.use(
      http.get(`${API}/accounts/${ID}`, () => {
        loads += 1;
        return HttpResponse.json({ data: { ...BOLA, open_people_count: loads === 1 ? 0 : 2 } });
      }),
        http.get(`${API}/accounts`, () => HttpResponse.json(paginated([anAccount({ id: 'U1', name: 'Ada Obi', role: 'admin' })]))),
      http.post(`${API}/accounts/${ID}/deactivate`, () =>
        HttpResponse.json(
          { message: 'Check the form.', code: 'validation_failed', errors: { hand_people_to: ['Choose who takes over their 2 people.'] } },
          { status: 422 },
        ),
      ),
    );
    const { user } = open();

    let dialog = await startDeactivating(user);
    expect(within(dialog).queryByRole('radio')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(loads).toBe(2));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());

    dialog = await startDeactivating(user);
    expect(within(dialog).getByRole('radio', { name: 'Hand them to one person' })).toBeInTheDocument();
  });

  test('keeps the picker disabled until the accounts have loaded', async () => {
    serve();
    server.use(http.get(`${API}/accounts`, () => new Promise(() => {})));
    const { user } = open();

    const dialog = await startDeactivating(user);
    expect(within(dialog).getByRole('button', { name: /Hand them to/ })).toBeDisabled();
  });
});
