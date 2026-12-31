import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onlineManager } from '@tanstack/react-query';
import { describe, expect, test, vi } from 'vitest';
import { aFollowUpLeader, aMe, anAccount, aPerson } from '@/test/fixtures';
import { pageColumnOf } from '@/test/queries';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const ID = '01JACCOUNT0000000000000002';
const URL_ = `${API}/accounts/${ID}`;
const BOLA = anAccount({
  id: ID,
  name: 'Bola K',
  email: 'bola@example.com',
  phone: '+2348031234567',
  gender: 'male',
  role: 'worker',
  status: 'active',
});
/** Bola's page under Members (phase O): the account's page is under it. */
const PERSON_ID = '01JPERSONBOLA0000000000000';
const PERSON_PATH = `/dashboard/members/${PERSON_ID}`;
const PERSON = aPerson({
  id: PERSON_ID,
  name: 'Bola K',
  membership: 'member',
  journey_status: null,
  source: null,
  has_account: true,
  account: { id: ID, role: 'worker', status: 'active', last_sign_in_at: null },
});
const servePerson = (person = PERSON) =>
  server.use(http.get(`${API}/people/${PERSON_ID}`, () => HttpResponse.json({ data: person })));

const serveAccount = (account = BOLA) =>
  server.use(http.get(URL_, () => HttpResponse.json({ data: account })));

const answer = (method, url, status, body) => {
  const seen = { body: null, calls: 0 };
  server.use(
    http[method](url, async ({ request }) => {
      seen.calls += 1;
      seen.body = await request.json().catch(() => null);
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json(body, { status });
    }),
  );
  return seen;
};

const open = (me = aMe('admin'), { person = PERSON } = {}) => {
  servePerson(person);
  return renderWithApp({ route: `${PERSON_PATH}/account`, session: aSession(), me });
};

/** A banner's facts, term to value. */
const factsOf = (region) =>
  Object.fromEntries([...region.querySelectorAll('dt')].map((term) => [term.textContent, term.nextElementSibling.textContent]));
const FACT_TERMS = ['Email', 'Role', 'Last signed in', 'Added on'];
/** The loaded banner: their name heads the skeleton too, so wait for the page under it. */
const loadedBanner = async () => {
  await screen.findByTestId('account-detail');
  return screen.getByRole('region', { name: 'Bola K' });
};

async function choose(user, label, option) {
  await user.click(screen.getByRole('button', { name: new RegExp(label) }));
  await user.click(await screen.findByRole('option', { name: option }));
}

describe('MemberAccountPage banner (design A)', () => {
  test('the banner: status, the admin’s buttons and four facts', async () => {
    serveAccount({ ...BOLA, last_sign_in_at: null });
    open();

    const banner = await loadedBanner();
    expect(within(banner).getByRole('heading', { level: 1, name: 'Bola K' })).toBeInTheDocument();
    expect(banner).toHaveTextContent('Sign-in');
    expect(banner.querySelector('[data-banner-labels]')).toHaveTextContent('Active');
    expect(factsOf(banner)).toEqual({
      Email: 'bola@example.com',
      Role: 'Member',
      'Last signed in': 'Never',
      'Added on': '1 Nov 2026',
    });
    expect(within(banner).getByRole('button', { name: 'Deactivate' })).toBeInTheDocument();
  });

  test('the banner and the cards under it are spaced apart, as on a person’s page', async () => {
    serveAccount(BOLA);
    open();

    const banner = await loadedBanner();
    expect(pageColumnOf(banner)).toHaveClass('flex', 'flex-col', 'gap-6');
  });

  test('a read-only viewer gets no buttons in the banner', async () => {
    serveAccount();
    open(aFollowUpLeader());

    const banner = await loadedBanner();
    expect(factsOf(banner)['Last signed in']).toBe('28 Nov 2026, 2:05 pm');
    expect(banner.querySelector('[data-banner-actions]')).toBeNull();
  });

  test('Details and Profile are cards with their headings by their icons', async () => {
    serveAccount();
    open(aFollowUpLeader());

    for (const name of ['Details', 'Profile']) {
      const card = await screen.findByRole('region', { name });
      expect(within(card).getByRole('heading', { level: 2, name })).toBeInTheDocument();
      expect(card.querySelector('.bg-primary-100')).not.toBeNull();
      // Their rows are chips: the icon's 32px square sits in each term.
      for (const term of card.querySelectorAll('dt')) expect(term.querySelector('.size-8')).not.toBeNull();
    }
  });
});

describe('MemberAccountPage layout', () => {
  test('shows their profile details and units, each with their place, read-only to a Follow-up leader (2D item 1, ADR 0022)', async () => {
    serveAccount({
      ...BOLA,
      whatsapp: '+2348037654321',
      birthday: { day: 7, month: 3, year: 1994 },
      address: '12 Ring Road',
      area: 'Bodija',
      city: 'Ibadan',
      state: 'Oyo',
      landmark: null,
      units: [
        { id: 'U1', name: 'Media', kind: null, position: 'leader' },
        { id: 'U2', name: 'Follow-up', kind: 'follow_up', position: 'assistant' },
        { id: 'U3', name: 'Prayer', kind: null, position: 'member' },
      ],
    });
    open(aFollowUpLeader());

    const profile = await screen.findByRole('region', { name: 'Profile' });
    expect(profile).toHaveTextContent('0803 765 4321');
    expect(profile).toHaveTextContent('7 March 1994');
    expect(profile).toHaveTextContent('12 Ring Road');
    expect(profile).toHaveTextContent('Bodija, Ibadan, Oyo');
    expect(profile).toHaveTextContent('Media (Leader)');
    expect(profile).toHaveTextContent('Follow-up (Assistant leader)');
    expect(profile).toHaveTextContent('Prayer (Member)');
    expect(within(profile).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(profile).queryByRole('link')).not.toBeInTheDocument();
  });

  test('links each unit to its page for an admin, and says when they’re in none', async () => {
    serveAccount({ ...BOLA, units: [{ id: 'U1', name: 'Media', kind: null, position: 'member' }] });
    const { unmount } = open();

    const profile = await screen.findByRole('region', { name: 'Profile' });
    expect(within(profile).getByRole('link', { name: 'Media' })).toHaveAttribute(
      'href',
      '/dashboard/units/U1',
    );
    unmount();

    serveAccount({ ...BOLA, units: [] });
    open();
    expect(await screen.findByRole('region', { name: 'Profile' })).toHaveTextContent('Not in a unit yet');
  });

  test('goes back to their page, and sets the details beside the status across the page (2C items 5 and 14)', async () => {
    serveAccount();
    open();

    expect(await screen.findByRole('link', { name: 'Back to Bola K' })).toHaveAttribute('href', PERSON_PATH);
    expect((await screen.findByTestId('account-detail')).className).toMatch(/xl:grid-cols-3/);
    expect(screen.getByRole('main').querySelector('.max-w-2xl')).toBeNull();
  });
});

describe('MemberAccountPage while loading', () => {
  const serveSlowly = () => {
    const pending = {};
    server.use(
      http.get(
        URL_,
        () =>
          new Promise((resolve) => {
            pending.release = () => resolve(HttpResponse.json({ data: BOLA }));
          }),
      ),
    );
    return pending;
  };

  /** The banner while the account loads: their name is known from their person already. */
  const bannerSkeleton = async () => {
    const banner = (await screen.findByRole('heading', { level: 1, name: 'Bola K' })).closest('[data-skeleton-banner]');
    expect(banner).toHaveTextContent('Sign-in');
    expect([...banner.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(FACT_TERMS);
    expect(banner.querySelector('[data-banner-labels]').children).toHaveLength(1);
    return banner;
  };

  test('mirrors the page for an admin: the banner with its button, the Details form and Profile', async () => {
    const pending = serveSlowly();
    open();

    const banner = await bannerSkeleton();
    // Bola is active, so Deactivate alone (their person says so before the account arrives).
    expect(banner.querySelector('[data-banner-actions]').children).toHaveLength(1);
    const page = screen.getByRole('main');
    expect(within(page).getByText('Details')).toBeInTheDocument();
    expect(within(page).getByText('Profile')).toBeInTheDocument();
    expect(page.querySelectorAll('[data-skeleton-row]')).toHaveLength(4); // the Profile card (2D item 1)
    // The names side by side, then email, phone, gender, role and the switch, then the button.
    const [names, rest] = page.querySelectorAll('[data-skeleton-fields]');
    expect(names).toHaveClass('sm:grid-cols-2');
    expect(names.children).toHaveLength(2);
    expect(rest.children).toHaveLength(5);
    expect(page.querySelectorAll('[data-skeleton-button]')).toHaveLength(1);

    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();
    expect(await loadedBanner()).not.toHaveAttribute('data-skeleton-banner');
  });

  test('a deactivated account’s banner waits with its two buttons', async () => {
    const pending = serveSlowly();
    open(aMe('admin'), { person: { ...PERSON, account: { ...PERSON.account, status: 'deactivated' } } });

    const banner = await bannerSkeleton();
    expect(banner.querySelector('[data-banner-actions]').children).toHaveLength(2);
    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();
  });

  test('mirrors the read-only page for a Follow-up leader: no buttons, five detail rows and Profile', async () => {
    const pending = serveSlowly();
    open(aFollowUpLeader());

    const banner = await bannerSkeleton();
    expect(banner.querySelector('[data-banner-actions]')).toBeNull();
    const page = screen.getByRole('main');
    expect(within(page).getByText('Details')).toBeInTheDocument();
    expect(page.querySelectorAll('[data-skeleton-row]')).toHaveLength(5 + 4);
    expect(page.querySelector('[data-skeleton-fields]')).toBeNull();

    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();
    await loadedBanner();
    expect(
      within(screen.getByTestId('account-detail').querySelector('dl')).getAllByRole('term'),
    ).toHaveLength(5);
  });
});

describe('MemberAccountPage for an admin', () => {
  test('a person without a last name must add one to save', async () => {
    serveAccount(anAccount({ ...BOLA, name: 'Bola', first_name: 'Bola', last_name: null }));
    const seen = answer('patch', URL_, 200, { data: BOLA });
    const { user } = open();

    expect(await screen.findByLabelText('Last name')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Enter their last name.')).toBeInTheDocument();
    expect(seen.body).toBeNull();
  });

  test('edits name, email, phone, gender, role and first timers; there is no team', async () => {
    serveAccount();
    const seen = answer('patch', URL_, 200, { data: BOLA });
    const { user } = open(aMe('super_admin'));

    const last = await screen.findByLabelText('Last name');
    await user.clear(last);
    await user.type(last, 'Kay');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    expect(screen.queryByRole('button', { name: /Team/ })).not.toBeInTheDocument();
    await choose(user, 'Role', 'Admin');
    await user.click(screen.getByRole('switch', { name: 'Gets new first timers' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Account saved')).toBeInTheDocument();
    expect(seen.body).toEqual({
      first_name: 'Bola',
      last_name: 'Kay',
      email: 'bola@example.com',
      phone: '+2348031234567',
      gender: 'female',
      role: 'admin',
      receives_first_timers: false,
    });
  });

  test('saving while offline says so, instead of spinning forever', async () => {
    serveAccount();
    server.use(http.patch(URL_, () => HttpResponse.error()));
    const { user } = open();
    const name = await screen.findByLabelText('Last name');

    onlineManager.setOnline(false);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    try {
      await user.type(name, ' K');
      await user.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'You’re offline. Check your connection and try again.',
      );
    } finally {
      onlineManager.setOnline(true);
    }
  });

  test('a background refresh that fails keeps the page and unsaved edits', async () => {
    serveAccount();
    const { queryClient, user } = open();
    const name = await screen.findByLabelText('Last name');
    await user.clear(name);
    await user.type(name, 'Kay');

    server.use(
      http.get(URL_, () =>
        HttpResponse.json(
          { message: 'Server error.', code: 'server_error', request_id: 'R' },
          { status: 500 },
        ),
      ),
    );
    await queryClient.refetchQueries();
    await waitFor(() =>
      expect(
        queryClient
          .getQueryCache()
          .getAll()
          .some((query) => query.state.status === 'error'),
      ).toBe(true),
    );

    expect(screen.queryByText('This couldn’t load')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Last name')).toHaveValue('Kay');
  });

  test('the first-timer switch is only for someone in the Follow-up unit (ADR 0022)', async () => {
    serveAccount({ ...BOLA, in_follow_up: false });
    open();

    await screen.findByLabelText('First name');
    expect(screen.queryByRole('switch', { name: 'Gets new first timers' })).not.toBeInTheDocument();
  });

  test('a role change warns that they’ll be signed out', async () => {
    serveAccount();
    const { user } = open(aMe('super_admin'));
    await screen.findByLabelText('First name');
    expect(screen.queryByText('They’ll be signed out and must sign in again.')).not.toBeInTheDocument();

    await choose(user, 'Role', 'Admin');

    expect(screen.getByText('They’ll be signed out and must sign in again.')).toBeInTheDocument();
  });

  test('changing an invited account’s email says a new invitation goes out', async () => {
    serveAccount({ ...BOLA, status: 'invited', last_sign_in_at: null });
    const { user } = open();

    const email = await screen.findByLabelText('Email');
    await user.clear(email);
    await user.type(email, 'bola.k@example.com');

    expect(screen.getByText('We’ll send a new invitation to the new address.')).toBeInTheDocument();
  });

  test('a 409 last_super_admin shows an alert', async () => {
    serveAccount({ ...BOLA, role: 'super_admin' });
    const message = 'The church must keep at least one active super admin.';
    answer('patch', URL_, 409, { message, code: 'last_super_admin', request_id: 'R' });
    const { user } = open(aMe('super_admin'));

    await screen.findByLabelText('First name');
    await choose(user, 'Role', 'Admin');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  test('deactivating asks first; deactivating yourself shows the API’s reason', async () => {
    serveAccount();
    const message = 'You can’t deactivate your own account.';
    answer('post', `${URL_}/deactivate`, 409, { message, code: 'cannot_deactivate_self', request_id: 'R' });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Deactivate' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Deactivate Bola K?' });
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    // The banner has no room for a form error: it's a toast.
    expect((await screen.findByText(message)).closest('[data-tone]')).toHaveAttribute('data-tone', 'error');
  });

  test('deactivating shows the new status', async () => {
    serveAccount();
    answer('post', `${URL_}/deactivate`, 200, { data: { ...BOLA, status: 'deactivated' } });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Deactivate' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Deactivate' }),
    );

    expect(await screen.findByRole('button', { name: 'Reactivate' })).toBeInTheDocument();
  });

  test('a deactivated account can be deleted permanently once their name is typed, then it’s back to Members (2F item 4)', async () => {
    serveAccount({ ...BOLA, status: 'deactivated' });
    const seen = answer('delete', URL_, 204);
    const { user, router } = open();

    await user.click(await screen.findByRole('button', { name: 'Delete permanently' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete Bola K permanently?' });
    expect(dialog).toHaveTextContent('“Deleted member”');
    const confirm = within(dialog).getByRole('button', { name: 'Delete permanently' });
    expect(confirm).toBeDisabled();

    await user.type(within(dialog).getByLabelText('Type Bola K to confirm'), 'Bola K');
    await user.click(confirm);

    expect(await screen.findByText('Bola K deleted.')).toBeInTheDocument();
    // Their details were their person's, so the person goes too (DeleteAccount): back to the list, not their page.
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/members'));
    expect(seen.calls).toBe(1);
  });

  test('a refused delete keeps the dialog open and says why', async () => {
    serveAccount({ ...BOLA, status: 'deactivated' });
    const message = 'Deactivate the account before deleting it.';
    answer('delete', URL_, 409, { message, code: 'deactivate_first', request_id: 'R' });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Delete permanently' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.type(within(dialog).getByLabelText('Type Bola K to confirm'), 'Bola K');
    await user.click(within(dialog).getByRole('button', { name: 'Delete permanently' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  test('an active account can’t be deleted, only deactivated', async () => {
    serveAccount();
    open();

    expect(await screen.findByRole('button', { name: 'Deactivate' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete permanently' })).not.toBeInTheDocument();
  });

  test('Resend invitation shows only for invited accounts', async () => {
    serveAccount({ ...BOLA, status: 'invited' });
    const seen = answer('post', `${URL_}/invitation`, 204);
    const { user, unmount } = open();

    await user.click(await screen.findByRole('button', { name: 'Resend invitation' }));
    expect(await screen.findByText('Invitation sent again to bola@example.com')).toBeInTheDocument();
    expect(seen.calls).toBe(1);
    unmount();

    serveAccount();
    open();
    await screen.findByLabelText('First name');
    expect(screen.queryByRole('button', { name: 'Resend invitation' })).not.toBeInTheDocument();
  });
});

describe('MemberAccountPage for a Follow-up leader', () => {
  test('shows everything read-only', async () => {
    serveAccount({ ...BOLA, receives_first_timers: false });
    open(aFollowUpLeader());

    expect(within(await loadedBanner()).getByRole('heading', { level: 1, name: 'Bola K' })).toBeInTheDocument();
    const details = within(screen.getByTestId('account-detail').querySelector('dl'));
    expect(details.getByText('bola@example.com')).toBeInTheDocument();
    expect(details.getByText('Member')).toBeInTheDocument();
    expect(details.getByText('Off')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument();
  });

  test('says "Not given" for a gender nobody gave, not Male', async () => {
    serveAccount({ ...BOLA, gender: null });
    open(aFollowUpLeader());

    await loadedBanner();
    const gender = within(screen.getByTestId('account-detail').querySelector('dl')).getByText(
      'Gender',
    ).nextElementSibling;
    expect(gender).toHaveTextContent('Not given');
  });
});

describe('MemberAccountPage, not found', () => {
  test('a 404 shows Account not found', async () => {
    server.use(
      http.get(URL_, () =>
        HttpResponse.json({ message: 'Not found.', code: 'not_found', request_id: 'R' }, { status: 404 }),
      ),
    );
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Account not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Bola K' })).toHaveAttribute('href', PERSON_PATH);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Account not found' }).closest('[data-not-found]'),
    ).toHaveClass('mx-auto', 'text-center');
  });

  test('a member who doesn’t sign in has no account to show (phase O)', async () => {
    open(aMe('admin'), { person: { ...PERSON, has_account: false, account: null } });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Bola K doesn’t sign in' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Bola K' })).toHaveAttribute('href', PERSON_PATH);
  });

  test('someone not found goes back to Members (phase O)', async () => {
    server.use(
      http.get(`${API}/people/${PERSON_ID}`, () =>
        HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 }),
      ),
    );
    renderWithApp({ route: `${PERSON_PATH}/account`, session: aSession(), me: aMe('admin') });

    expect(await screen.findByRole('heading', { level: 1, name: 'Person not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Members' })).toHaveAttribute(
      'href',
      '/dashboard/members',
    );
  });

  test('only those who see accounts open it (phase O)', async () => {
    serveAccount();
    open(aMe('worker'));

    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
  });
});

describe('MemberAccountPage roles (phase A)', () => {
  const roleOptions = async (user) => {
    await user.click(await screen.findByRole('button', { name: /Role/ }));
    const names = (await screen.findAllByRole('option')).map((option) => option.textContent);
    await user.keyboard('{Escape}');
    return names;
  };

  test('offers Super admin and Admin to a super admin only', async () => {
    serveAccount();
    const asOwner = open(aMe('super_admin'));
    expect(await roleOptions(asOwner.user)).toEqual(['Super admin', 'Admin', 'Member']);
  });

  test('shows an admin another admin read-only, without the actions', async () => {
    serveAccount({ ...BOLA, role: 'admin' });
    open(aMe('admin'));

    expect(within(await loadedBanner()).getByRole('heading', { level: 1, name: 'Bola K' })).toBeInTheDocument();
    const details = within(screen.getByTestId('account-detail').querySelector('dl'));
    expect(details.getByText('Admin')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument();
  });

  test('lets an admin keep a member a member, and nothing higher', async () => {
    serveAccount();
    const asAdmin = open(aMe('admin'));
    expect(await roleOptions(asAdmin.user)).toEqual(['Member']);
  });
});
