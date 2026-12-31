import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aChurch, aFollowUpLeader, aMe, anAccount, paginated } from '@/test/fixtures';
import { titleIconsOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const NO_PROFILE = {
  address: null,
  city: null,
  postal_code: null,
  state: null,
  map_url: null,
  contact_phone: null,
  whatsapp_phone: null,
  contact_email: null,
  website: null,
  facebook_url: null,
  instagram_url: null,
  youtube_url: null,
  x_url: null,
  tiktok_url: null,
  telegram_url: null,
};

const serveSettings = (overrides) =>
  server.use(http.get(`${API}/church`, () => HttpResponse.json({ data: aChurch(overrides) })));

/** Keeps what the page sends, answering with the church as saved. */
const captureSave = () => {
  const sent = {};
  server.use(
    http.patch(`${API}/church`, async ({ request }) => {
      sent.body = await request.json();
      return HttpResponse.json({ data: aChurch(sent.body) });
    }),
  );
  return sent;
};

const open = (role = 'admin') =>
  renderWithApp({ route: '/dashboard/settings/church', session: aSession(), me: aMe(role) });

const region = (name) => screen.getByRole('region', { name });

describe('ChurchSettingsPage', () => {
  test('is called Church details, as the menu calls it (phase O)', async () => {
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Church details' }, { timeout: 10_000 })).toBeInTheDocument();
  });

  test('while loading, it mirrors the page: the Church form, the Logo and the Emails and contact form in its parts', async () => {
    const pending = {};
    server.use(
      http.get(
        `${API}/church`,
        () =>
          new Promise((resolve) => {
            pending.release = () => resolve(HttpResponse.json({ data: aChurch() }));
          }),
      ),
    );
    open();

    const page = await screen.findByTestId('church-settings');
    expect(within(page).getByText('Church')).toBeInTheDocument();
    expect(within(page).getByText('Logo')).toBeInTheDocument();
    // The fixed country row, then name, tagline and time zone; the About box and a button.
    expect(page.querySelectorAll('[data-skeleton-row]')).toHaveLength(1);
    // The three identity fields, then the sign-off, five for where it is, four to reach it and six social links.
    expect(page.querySelectorAll('[data-skeleton-fields] > div')).toHaveLength(19);
    expect(page.querySelectorAll('[data-skeleton-button]')).toHaveLength(2);
    // The contact form's parts keep their titles while it loads.
    expect([...page.querySelectorAll('legend')].map((legend) => legend.textContent)).toEqual([
      'Emails',
      'Where it is',
      'How to reach it',
      'Social media',
    ]);

    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();
    expect(await screen.findByLabelText('Church name')).toHaveValue('GCCC Ojodu');
  });

  test('uses the whole width: each part is a section with its title and a line beside it (2C item 5)', async () => {
    serveSettings();
    open();

    await screen.findByLabelText('Church name');
    expect(screen.getByTestId('church-settings').className).not.toMatch(/max-w-/);
    expect(region('Church')).toHaveTextContent('The country is fixed: phone numbers are checked against it.');
    expect(region('Logo')).toBeInTheDocument();
    expect(region('Emails and contact')).toBeInTheDocument();
  });

  test('each section’s title has its round icon (design A)', async () => {
    serveSettings();
    open();

    await screen.findByLabelText('Church name');
    for (const name of ['Church', 'Logo', 'Emails and contact']) expect(titleIconsOf(region(name)), name).toHaveLength(1);
  });

  test.each(['admin', 'super_admin'])(
    'a %s renames the church, gives its tagline and about, and changes its time zone; the country stays fixed (spec 18.10)',
    async (role) => {
      serveSettings();
      const sent = captureSave();
      const { user } = open(role);

      await screen.findByLabelText('Church name');
      const church = region('Church');
      expect(within(church).getByText('Nigeria')).toBeInTheDocument();
      const name = within(church).getByLabelText('Church name');
      await user.clear(name);
      await user.type(name, 'GCCC Bodija');
      await user.type(within(church).getByLabelText('Tagline'), 'Raising a glorious church');
      await user.type(within(church).getByLabelText('About'), 'A church in Ibadan.');
      await user.click(within(church).getByRole('button', { name: /Time zone/ }));
      await user.click(await screen.findByRole('option', { name: 'Europe/London' }));
      await user.click(within(church).getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByText('Church details saved')).toBeInTheDocument();
      expect(sent.body).toEqual({
        name: 'GCCC Bodija',
        tagline: 'Raising a glorious church',
        about: 'A church in Ibadan.',
        timezone: 'Europe/London',
      });
    },
  );

  test('a cleared tagline and about are sent as nothing', async () => {
    serveSettings({ tagline: 'Raising a glorious church', about: 'A church in Ibadan.' });
    const sent = captureSave();
    const { user } = open();

    const tagline = await screen.findByLabelText('Tagline');
    expect(tagline).toHaveValue('Raising a glorious church');
    await user.clear(tagline);
    await user.clear(screen.getByLabelText('About'));
    await user.click(within(region('Church')).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(sent.body).toMatchObject({ tagline: null, about: null }));
  });

  test('the short name is worked out, so it’s shown under the name and never asked for (phase N)', async () => {
    serveSettings({ name: 'GCCC Ibadan', short_name: 'GCCC Ib' });
    open();

    expect(await screen.findByLabelText('Church name')).toHaveAccessibleDescription(
      'The app and emails use it. Where there’s little room, it’s shortened to “GCCC Ib”.',
    );
    expect(screen.queryByLabelText('Short name')).not.toBeInTheDocument();
  });

  test('a name of one word has no short form to mention', async () => {
    serveSettings({ name: 'Dominion', short_name: 'Dominion' });
    open();

    expect(await screen.findByLabelText('Church name')).toHaveAccessibleDescription('The app and emails use it.');
  });

  test('the church can’t be saved without a name', async () => {
    serveSettings();
    const { user } = open();

    await screen.findByLabelText('Church name');
    const church = region('Church');
    await user.clear(within(church).getByLabelText('Church name'));
    await user.click(within(church).getByRole('button', { name: 'Save changes' }));

    expect(await within(church).findByText('Enter the church’s name.')).toBeInTheDocument();
  });

  test('an admin edits where the church is and the email sign-off', async () => {
    serveSettings();
    const sent = captureSave();
    const { user } = open();

    const contact = await screen.findByRole('region', { name: 'Emails and contact' });
    const city = await within(contact).findByLabelText('City');
    expect(city).toHaveValue('Lagos');
    await user.clear(city);
    await user.type(city, 'Ibadan');
    await user.type(within(contact).getByLabelText('Postcode'), '200284');
    await user.type(within(contact).getByLabelText('State'), 'Oyo');
    await user.type(within(contact).getByLabelText('Map link'), 'https://maps.app.goo.gl/abc123');
    await user.clear(within(contact).getByLabelText('Email sign-off'));
    await user.click(within(contact).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Church details saved')).toBeInTheDocument();
    await waitFor(() =>
      expect(sent.body).toEqual({
        sign_off_name: null,
        ...NO_PROFILE,
        city: 'Ibadan',
        postal_code: '200284',
        state: 'Oyo',
        map_url: 'https://maps.app.goo.gl/abc123',
      }),
    );
  });

  test('says who signs the emails, and that the one who sends an email signs it (phase N)', async () => {
    serveSettings();
    open();

    const emails = await screen.findByRole('group', { name: 'Emails' });
    expect(within(emails).getByLabelText('Email sign-off')).toHaveValue('Church Admin');
    expect(emails).toHaveAccessibleDescription(
      'Who signs the emails the app sends by itself, over the church’s name. An email someone sends has their own name.',
    );
  });

  test('refuses a map link that isn’t a full https address, without sending it', async () => {
    serveSettings();
    let sent = false;
    server.use(
      http.patch(`${API}/church`, () => {
        sent = true;
        return HttpResponse.json({ data: aChurch() });
      }),
    );
    const { user } = open();

    const contact = await screen.findByRole('region', { name: 'Emails and contact' });
    await user.type(await within(contact).findByLabelText('Map link'), 'maps.google.com/x');
    await user.click(within(contact).getByRole('button', { name: 'Save changes' }));

    expect(await within(contact).findByText('Enter the map’s full web address, starting with https://.')).toBeInTheDocument();
    expect(sent).toBe(false);
  });

  test('takes a WhatsApp number of its own, sent in full international form', async () => {
    serveSettings();
    const sent = captureSave();
    const { user } = open();

    const contact = await screen.findByRole('region', { name: 'Emails and contact' });
    await user.type(await within(contact).findByLabelText('WhatsApp number'), '0805 555 0000');
    await user.click(within(contact).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(sent.body).toMatchObject({ whatsapp_phone: '+2348055550000', contact_phone: null }));
  });

  test('has no Units section: units have their own pages (ADR 0022)', async () => {
    serveSettings();
    open();

    expect(await screen.findByLabelText('Church name')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Units' })).not.toBeInTheDocument();
  });

  test('a Follow-up leader can’t open church settings', async () => {
    serveSettings();
    renderWithApp({ route: '/dashboard/settings/church', session: aSession(), me: aFollowUpLeader() });

    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('City')).not.toBeInTheDocument();
  });
});

describe('ChurchSettingsPage: contact details, social links and logo', () => {
  test('an admin saves the contact details and social links', async () => {
    serveSettings();
    let body;
    server.use(
      http.patch(`${API}/church`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: aChurch(body) });
      }),
    );
    const { user } = open();

    await user.type(await screen.findByLabelText('Address'), '12 Church Street, Ojodu');
    await user.type(screen.getByLabelText('Phone'), '0803 123 4567');
    await user.type(screen.getByLabelText('Email'), 'hello@gcccojodu.org');
    await user.type(within(region('Emails and contact')).getByLabelText('Website'), 'https://gcccojodu.org');
    await user.type(screen.getByLabelText('Facebook'), 'https://web.facebook.com/gcccojodu');
    await user.click(within(region('Emails and contact')).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Church details saved')).toBeInTheDocument();
    expect(body).toMatchObject({
      address: '12 Church Street, Ojodu',
      contact_phone: '+2348031234567',
      contact_email: 'hello@gcccojodu.org',
      website: 'https://gcccojodu.org',
      facebook_url: 'https://web.facebook.com/gcccojodu',
      instagram_url: null,
    });
  });

  test('takes a Telegram link of its own, and refuses one that isn’t on Telegram (2D item 3)', async () => {
    serveSettings();
    let body;
    server.use(
      http.patch(`${API}/church`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: aChurch(body) });
      }),
    );
    const { user } = open();

    const telegram = await screen.findByLabelText('Telegram');
    await user.type(telegram, 'https://telegram.evil.example/x');
    await user.click(within(region('Emails and contact')).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Enter a link to your Telegram page.')).toBeInTheDocument();

    await user.clear(telegram);
    await user.type(telegram, 'https://t.me/gcccibadan');
    await user.click(within(region('Emails and contact')).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(body).toMatchObject({ telegram_url: 'https://t.me/gcccibadan' }));
  });

  test('refuses a social link that isn’t on that network’s site, without sending it', async () => {
    serveSettings();
    let sent = false;
    server.use(
      http.patch(`${API}/church`, () => {
        sent = true;
        return HttpResponse.json({ data: aChurch() });
      }),
    );
    const { user } = open();

    await user.type(await screen.findByLabelText('Facebook'), 'https://facebook.com.evil.example/x');
    await user.type(within(region('Emails and contact')).getByLabelText('Website'), 'gcccojodu.org');
    await user.click(within(region('Emails and contact')).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Enter a link to your Facebook page.')).toBeInTheDocument();
    expect(screen.getByText('Enter the full web address, starting with https://.')).toBeInTheDocument();
    expect(sent).toBe(false);
  });

  test('puts the server’s message on the field it belongs to', async () => {
    serveSettings();
    server.use(
      http.patch(`${API}/church`, () =>
        HttpResponse.json(
          { message: 'Invalid.', code: 'validation_failed', errors: { contact_email: ['That email can’t receive mail.'] } },
          { status: 422 },
        ),
      ),
    );
    const { user } = open();

    await user.type(await screen.findByLabelText('Email'), 'hello@gcccojodu.org');
    await user.click(within(region('Emails and contact')).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('That email can’t receive mail.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  test('shows the church’s logo, with a way to upload one', async () => {
    server.use(
      http.get(`${API}/church`, () =>
        HttpResponse.json({ data: aChurch({ logo_url: 'https://res.cloudinary.com/demo/image/upload/v1/ojodu' }) }),
      ),
    );
    open();

    expect(await screen.findByRole('group', { name: 'Logo' })).toBeInTheDocument();
    // The card's header says "Logo"; the upload's own label is for screen readers only.
    expect(within(screen.getByRole('group', { name: 'Logo' })).getByText('Logo')).toHaveClass('sr-only');
    expect(within(screen.getByRole('group', { name: 'Logo' })).getByRole('img', { name: 'GCCC Ojodu logo' })).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/v1/ojodu',
    );
    expect(screen.getByRole('button', { name: 'Choose another image' })).toBeInTheDocument();
  });
});

describe('ChurchSettingsPage, Church admins (ADR 0059)', () => {
  const OWNER = anAccount({ id: '01JACCOUNTOWNER00000000000', name: 'Olu Owner', email: 'olu@example.com', role: 'super_admin' });
  const GRACE = anAccount({ id: '01JACCOUNTGRACE00000000000', name: 'Grace Bello', email: 'grace@example.com', role: 'admin', status: 'invited' });
  const TOBI = anAccount({ id: '01JACCOUNTTOBI000000000000', name: 'Tobi Ade', email: 'tobi@example.com', role: 'worker' });

  /** The accounts, listed as asked; records each search and change. */
  function serveAccounts({ refuse } = {}) {
    let accounts = [OWNER, GRACE, TOBI];
    const seen = { searches: [], changes: [] };
    serveSettings();
    server.use(
      http.get(`${API}/accounts`, ({ request }) => {
        const runsChurch = new URL(request.url).searchParams.get('filter[runs_church]') === '1';
        return HttpResponse.json(paginated(runsChurch ? accounts.filter((account) => account.role !== 'worker') : []));
      }),
      http.post(`${API}/accounts/search`, async ({ request }) => {
        const { filter, search } = await request.json();
        seen.searches.push([filter.role, filter.status, search]);
        return HttpResponse.json(paginated(accounts.filter((account) => account.role === 'worker' && account.name.includes(search))));
      }),
      http.patch(`${API}/accounts/:id`, async ({ request, params }) => {
        const body = await request.json();
        seen.changes.push([params.id, body]);
        if (refuse) return HttpResponse.json({ message: 'You can’t do that.', code: 'forbidden' }, { status: 403 });
        accounts = accounts.map((account) => (account.id === params.id ? { ...account, ...body } : account));
        return HttpResponse.json({ data: accounts.find((account) => account.id === params.id) });
      }),
    );
    return seen;
  }
  const openAs = (role) =>
    renderWithApp({ route: '/dashboard/settings/church', session: aSession(), me: aMe(role, { account: { id: OWNER.id, name: OWNER.name } }) });
  const table = () => screen.findByRole('table', { name: 'Church admins' });

  test('lists who runs the church; an admin can’t change them', async () => {
    serveAccounts();
    openAs('admin');

    const rows = within(await table()).getAllByRole('row').slice(1).map((row) => row.textContent);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('Olu Owner (you)');
    expect(rows[0]).toContain('Super admin');
    expect(rows[1]).toContain('grace@example.com');
    expect(rows[1]).toContain('Invited');
    expect(screen.getByText('A super admin adds and removes admins.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add an admin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeInTheDocument();
  });

  test('a super admin finds a member, reads what it gives them, and makes them an admin', async () => {
    const seen = serveAccounts();
    const { user } = openAs('super_admin');

    await table();
    await user.click(screen.getByRole('button', { name: 'Add an admin' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a church admin' });
    expect(within(dialog).getByText(/They’re signed out now, and have it when they sign in again\./)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Make them an admin' }));
    expect(await within(dialog).findByText('Choose who to make an admin.')).toBeInTheDocument();
    expect(seen.changes).toEqual([]);

    await user.type(within(dialog).getByRole('searchbox', { name: 'Find a member' }), 'Tobi{Enter}');
    await user.click(await within(dialog).findByText('Tobi Ade (tobi@example.com)'));
    await user.click(within(dialog).getByRole('button', { name: 'Make them an admin' }));

    expect(await screen.findByText('Tobi Ade is an admin now.')).toBeInTheDocument();
    expect(seen.searches).toContainEqual(['worker', 'active', 'Tobi']);
    expect(seen.changes).toEqual([[TOBI.id, { role: 'admin' }]]);
    expect(await within(await table()).findByText('Tobi Ade')).toBeInTheDocument();
  });

  test('says who can be found when nobody matches', async () => {
    serveAccounts();
    const { user } = openAs('super_admin');

    await table();
    await user.click(screen.getByRole('button', { name: 'Add an admin' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a church admin' });
    await user.type(within(dialog).getByRole('searchbox', { name: 'Find a member' }), 'Nobody{Enter}');
    expect(await within(dialog).findByText(/^No one found\. Only members who already sign in show here/)).toBeInTheDocument();
  });

  test('a super admin makes an admin a member again after a check; super admins have no Remove', async () => {
    const seen = serveAccounts();
    const { user } = openAs('super_admin');

    await table();
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Remove Grace Bello as an admin' }));
    const check = await screen.findByRole('alertdialog', { name: 'Remove Grace Bello as an admin?' });
    expect(check).toHaveTextContent('Grace stays a member');
    expect(seen.changes).toEqual([]);
    await user.click(within(check).getByRole('button', { name: 'Remove' }));

    expect(await screen.findByText('Grace Bello isn’t an admin any more.')).toBeInTheDocument();
    expect(seen.changes).toEqual([[GRACE.id, { role: 'worker' }]]);
    await waitFor(() => expect(screen.queryByText('Grace Bello')).not.toBeInTheDocument());
  });

  test('a refusal says so and changes nothing', async () => {
    serveAccounts({ refuse: true });
    const { user } = openAs('super_admin');

    await table();
    await user.click(screen.getByRole('button', { name: 'Remove Grace Bello as an admin' }));
    const check = await screen.findByRole('alertdialog');
    await user.click(within(check).getByRole('button', { name: 'Remove' }));
    expect(await screen.findByText('You can’t do that.')).toBeInTheDocument();
    expect(check).toBeInTheDocument();
  });

  test('while they load, the table and the button have their places', async () => {
    serveSettings();
    server.use(http.get(`${API}/accounts`, () => new Promise(() => {})));
    openAs('super_admin');

    const skeleton = await screen.findByTestId('table-skeleton');
    expect(within(skeleton).getAllByRole('columnheader', { hidden: true }).map((header) => header.textContent)).toEqual(['Name', 'Role', 'Actions']);
  });
});
