import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe } from '@/test/fixtures';
import { titleIconsOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Email settings (phase S, ADR 0055): admins and super admins; what email goes
// through and ZeptoMail's reports are changed by super admins (ADR 0059).

const SETTINGS = {
  batches: false,
  tracking: false,
  batches_possible: true,
  service: 'zeptomail',
  source: 'server',
  sender_address: 'no-reply@example.org',
  sender_name: 'GCCC Ibadan',
  replies_to: 'hello@example.org',
  signed_by: 'Church Admin',
  can_change: false,
  connection: null,
  reports: {
    set_up: true,
    address: 'https://api.example.org/api/v1/webhooks/zeptomail',
    reachable: true,
    last_at: null,
  },
};

/** What a super admin gets besides: what they can change, never a key. */
const CHANGEABLE = {
  can_change: true,
  connection: {
    zeptomail_url: 'https://cpaas.zoho.com/v1.1/email',
    has_zeptomail_key: true,
    smtp_host: null,
    smtp_port: null,
    smtp_username: null,
    has_smtp_password: false,
  },
};
const NOT_SET_UP = { ...SETTINGS.reports, set_up: false };

function serve(settings = {}, { test, connection } = {}) {
  const seen = { updates: [], tests: [], connections: [], wentBack: 0, keys: 0 };
  let current = { ...SETTINGS, ...settings };
  server.use(
    http.get(`${API}/email-settings`, () => HttpResponse.json({ data: current })),
    http.put(`${API}/email-settings`, async ({ request }) => {
      const body = await request.json();
      seen.updates.push(body);
      current = { ...current, ...body };
      return HttpResponse.json({ data: current });
    }),
    http.post(`${API}/email-settings/test`, async ({ request }) => {
      const body = await request.json();
      seen.tests.push(body);
      return test
        ? test(body)
        : HttpResponse.json({ data: { sent: body.addresses.length, batch: Boolean(body.batch) } });
    }),
    http.put(`${API}/email-settings/connection`, async ({ request }) => {
      const body = await request.json();
      seen.connections.push(body);
      const refused = connection?.(body);
      if (refused) return refused;
      current = { ...current, source: 'app', service: body.service, sender_address: body.sender_address };
      return HttpResponse.json({ data: current });
    }),
    http.delete(`${API}/email-settings/connection`, () => {
      seen.wentBack += 1;
      const refused = connection?.(null);
      if (refused) return refused;
      current = { ...current, source: 'server' };
      return HttpResponse.json({ data: current });
    }),
    http.post(`${API}/email-settings/reports-key`, () => {
      seen.keys += 1;
      current = { ...current, reports: { ...current.reports, set_up: true } };
      return HttpResponse.json({ data: { key: `new-key-${seen.keys}`, address: current.reports.address } }, { status: 201 });
    }),
  );
  return seen;
}

const open = (me = aMe('admin')) =>
  renderWithApp({ route: '/dashboard/settings/email', session: aSession(), me });

const section = (name) => screen.getByRole('region', { name });
const refusal = (message) =>
  HttpResponse.json({ message: `Nothing was changed: the test email wasn’t accepted. ${message}`, code: 'email_connection_refused' }, { status: 422 });

describe('EmailSettingsPage', () => {
  test('shows how email goes, and turns batches on', async () => {
    const seen = serve();
    const { user } = open();

    const batches = await screen.findByRole('switch', { name: 'Send group emails in batches' });
    expect(batches).not.toBeChecked();
    expect(
      screen.getByText(/Emails with first names or sign-in details always go one at a time./),
    ).toBeInTheDocument();
    // Newsletters go another way, and have settings of their own (owner, 2026-12-31).
    expect(screen.getByText(/Newsletters don’t: they leave through Hostinger/)).toBeInTheDocument();
    expect(within(screen.getByTestId('email-settings-page')).getByRole('link', { name: 'Newsletter settings' })).toHaveAttribute('href', '/dashboard/settings/newsletter');
    const facts = section('How email is set up');
    expect(within(facts).getByText('ZeptoMail')).toBeInTheDocument();
    expect(within(facts).getByText('no-reply@example.org')).toBeInTheDocument();
    expect(within(facts).getByText('hello@example.org')).toBeInTheDocument();
    expect(within(facts).getAllByRole('link', { name: /Church details/ })[0]).toHaveAttribute(
      'href',
      '/dashboard/settings/church',
    );

    await user.click(batches);

    expect(await screen.findByText('Group emails go in batches now.')).toBeInTheDocument();
    expect(seen.updates).toEqual([{ batches: true }]);
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'Send group emails in batches' })).toBeChecked(),
    );
  });

  test('greys out batches and the batch test when email isn’t going through ZeptoMail', async () => {
    serve({ batches_possible: false, service: 'log', replies_to: null });
    open();

    expect(await screen.findByRole('switch', { name: 'Send group emails in batches' })).toBeDisabled();
    expect(
      screen.getByText('The church’s emails aren’t going through ZeptoMail here, so batches can’t be used.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'As a batch' })).toBeDisabled();
    const facts = section('How email is set up');
    expect(within(facts).getByText('Not sent: written to a file on the server')).toBeInTheDocument();
    expect(within(facts).getByText(/Nowhere yet: add the church’s email on/)).toBeInTheDocument();
  });

  test('says the opens and clicks need ZeptoMail’s reports when they aren’t set up', async () => {
    const seen = serve({ reports: NOT_SET_UP });
    const { user } = open();

    const tracking = await screen.findByRole('switch', { name: 'Count opens and clicks' });
    expect(
      screen.getByText('The counts reach the app only once ZeptoMail’s reports are set up, below.'),
    ).toBeInTheDocument();
    expect(within(section('ZeptoMail’s reports')).getByText('Not set up')).toBeInTheDocument();

    await user.click(tracking);

    expect(await screen.findByText('Opens and clicks are counted now.')).toBeInTheDocument();
    expect(seen.updates).toEqual([{ tracking: true }]);
  });

  test('sends a test email, and shows why one can’t go', async () => {
    const seen = serve(
      {},
      {
        test: (body) =>
          body.addresses.length > 1 && !body.batch
            ? HttpResponse.json(
                {
                  message: 'x',
                  code: 'validation_failed',
                  errors: { addresses: ['Give one address, or tick As a batch.'] },
                },
                { status: 422 },
              )
            : HttpResponse.json({ data: { sent: body.addresses.length, batch: Boolean(body.batch) } }),
      },
    );
    const { user } = open();

    const addresses = await screen.findByRole('textbox', { name: /Addresses/ });
    await user.type(addresses, 'one@example.com, two@example.com');
    await user.click(screen.getByRole('button', { name: 'Send test email' }));
    expect(await screen.findByText('Give one address, or tick As a batch.')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'As a batch' }));
    await user.click(screen.getByRole('button', { name: 'Send test email' }));

    expect(
      await screen.findByText(
        'Test batch sent. Open each email: its To line must show only its own address.',
      ),
    ).toBeInTheDocument();
    expect(seen.tests).toEqual([
      { addresses: ['one@example.com', 'two@example.com'], batch: false },
      { addresses: ['one@example.com', 'two@example.com'], batch: true },
    ]);
  });

  test('asks for an address before sending a test', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Send test email' }));

    expect(await screen.findByText('Give an address.')).toBeInTheDocument();
    expect(seen.tests).toEqual([]);
  });

  test('each section’s title has its round icon (design A)', async () => {
    serve();
    open();

    await screen.findByRole('switch', { name: 'Send group emails in batches' });
    for (const name of ['Group emails', 'Opens and clicks', 'Send a test email', 'How email is set up', 'ZeptoMail’s reports']) {
      expect(titleIconsOf(section(name)), name).toHaveLength(1);
    }
  });

  test('its facts are chip rows, loading and loaded (design A)', async () => {
    const pending = {};
    server.use(
      http.get(
        `${API}/email-settings`,
        () =>
          new Promise((resolve) => {
            pending.release = () => resolve(HttpResponse.json({ data: SETTINGS }));
          }),
      ),
    );
    open();

    await screen.findByTestId('email-settings-page');
    const rows = section('How email is set up').querySelectorAll('[data-skeleton-row]');
    expect(rows).toHaveLength(5);
    for (const row of rows) expect(row.querySelector('.size-8')).not.toBeNull();
    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();

    await within(section('How email is set up')).findByText('ZeptoMail');
    const terms = section('How email is set up').querySelectorAll('dt');
    expect(terms).toHaveLength(5);
    for (const term of terms) expect(term.querySelector('.size-8'), term.textContent).not.toBeNull();
  });

  test('its loading state has the page’s five sections', async () => {
    server.use(http.get(`${API}/email-settings`, () => new Promise(() => {})));
    open();

    const page = await screen.findByTestId('email-settings-page');
    for (const [title, rows] of [
      ['Group emails', 1],
      ['Opens and clicks', 1],
      ['Send a test email', 3],
      ['How email is set up', 5],
      ['ZeptoMail’s reports', 1],
    ]) {
      expect(
        within(page).getByRole('region', { name: title }).querySelectorAll('[data-skeleton-row]'),
      ).toHaveLength(rows);
    }
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  test('a page that can’t load says so, and can be asked again', async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/email-settings`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ message: 'Down' }, { status: 500 })
          : HttpResponse.json({ data: SETTINGS });
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('switch', { name: 'Send group emails in batches' })).toBeInTheDocument();
  });
});

describe('EmailSettingsPage, what email goes through (ADR 0059)', () => {
  const openDialog = async (user) => {
    await user.click(await screen.findByRole('button', { name: 'Change service or address' }));
    return screen.findByRole('dialog', { name: 'Change what email goes through' });
  };

  test('an admin sees it and who can change it, with no buttons', async () => {
    serve();
    open();

    const facts = await screen.findByRole('region', { name: 'How email is set up' });
    expect(await within(facts).findAllByText('Set on the server. A super admin can change it here.')).toHaveLength(2);
    expect(within(facts).queryByRole('button')).not.toBeInTheDocument();
    expect(within(section('ZeptoMail’s reports')).queryByRole('button')).not.toBeInTheDocument();
  });

  test('a super admin changes the sender’s address; a key left empty isn’t sent', async () => {
    const seen = serve(CHANGEABLE);
    const { user } = open(aMe('super_admin'));
    const dialog = await openDialog(user);

    expect(within(dialog).getByRole('radio', { name: 'ZeptoMail' })).toBeChecked();
    expect(within(dialog).getByLabelText('API address')).toHaveValue('https://cpaas.zoho.com/v1.1/email');
    // Browsers ignore "off" on a password field, and would fill in the super admin's own sign-in.
    expect(within(dialog).getByLabelText('Key')).toHaveAttribute('autocomplete', 'new-password');
    const key = within(dialog).getByLabelText('Key');
    expect(key).toHaveValue('');
    expect(key).toHaveAttribute('type', 'password');
    expect(key).toHaveAccessibleDescription('Leave it empty to keep the one in use.');
    const sender = within(dialog).getByLabelText('Sender’s address');
    await user.clear(sender);
    await user.type(sender, 'new@example.org');
    await user.click(within(dialog).getByRole('button', { name: 'Test and save' }));

    expect(await screen.findByText('Saved. The test email was accepted, so the church’s email goes this way now.')).toBeInTheDocument();
    expect(seen.connections).toEqual([
      { service: 'zeptomail', sender_address: 'new@example.org', zeptomail_url: 'https://cpaas.zoho.com/v1.1/email' },
    ]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const facts = section('How email is set up');
    expect(within(facts).getByText('new@example.org')).toBeInTheDocument();
    expect(within(facts).getAllByText('Set in the app.')).toHaveLength(2);
  });

  test('another mail server asks for its own details, and sends only those', async () => {
    const seen = serve(CHANGEABLE);
    const { user } = open(aMe('super_admin'));
    const dialog = await openDialog(user);

    await user.click(within(dialog).getByText('Another mail server'));
    expect(within(dialog).queryByLabelText('Key')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Test and save' }));
    expect(await within(dialog).findByText('Enter the mail server’s name, such as smtp.gmail.com.')).toBeInTheDocument();
    expect(within(dialog).getByText('Enter the username the mail server gave you.')).toBeInTheDocument();
    expect(within(dialog).getByText('Enter the password for this mail server.')).toBeInTheDocument();
    expect(seen.connections).toEqual([]);

    await user.type(within(dialog).getByLabelText('Mail server'), 'smtp.example.org');
    await user.type(within(dialog).getByLabelText('Username'), 'church');
    await user.type(within(dialog).getByLabelText('Password'), 'a secret');
    await user.click(within(dialog).getByRole('button', { name: /Port$/ }));
    await user.click(await screen.findByRole('option', { name: '465' }));
    await user.click(within(dialog).getByRole('button', { name: 'Test and save' }));

    await waitFor(() =>
      expect(seen.connections).toEqual([
        {
          service: 'smtp',
          sender_address: 'no-reply@example.org',
          smtp_host: 'smtp.example.org',
          smtp_port: 465,
          smtp_username: 'church',
          smtp_password: 'a secret',
        },
      ]),
    );
  });

  test('a refusal says why and keeps what was typed; one about a field goes on it', async () => {
    let answer = () => refusal('The sender’s address isn’t allowed.');
    serve(CHANGEABLE, { connection: () => answer() });
    const { user } = open(aMe('super_admin'));
    const dialog = await openDialog(user);

    await user.type(within(dialog).getByLabelText('Key'), 'typed-key');
    await user.click(within(dialog).getByRole('button', { name: 'Test and save' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Nothing was changed: the test email wasn’t accepted. The sender’s address isn’t allowed.',
    );
    expect(within(dialog).getByLabelText('Key')).toHaveValue('typed-key');

    answer = () =>
      HttpResponse.json(
        { message: 'x', code: 'validation_failed', errors: { zeptomail_url: ['Copy the API address from ZeptoMail.'] } },
        { status: 422 },
      );
    await user.click(within(dialog).getByRole('button', { name: 'Test and save' }));
    expect(await within(dialog).findByText('Copy the API address from ZeptoMail.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('API address')).toHaveFocus();
  });

  test('going back to the server’s settings asks first, and a refusal keeps the check open', async () => {
    let answer = () => refusal('Try again later.');
    const seen = serve({ ...CHANGEABLE, source: 'app' }, { connection: () => answer() });
    const { user } = open(aMe('super_admin'));

    await user.click(await screen.findByRole('button', { name: 'Use the server’s settings' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Use the server’s settings?' });
    expect(seen.wentBack).toBe(0);
    await user.click(within(dialog).getByRole('button', { name: 'Test and use them' }));
    expect(await screen.findByText(/Try again later\./)).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();

    answer = () => null;
    await user.click(within(dialog).getByRole('button', { name: 'Test and use them' }));
    expect(await screen.findByText('The church’s email goes by the server’s settings now.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Use the server’s settings' })).not.toBeInTheDocument());
  });

  test('on the server’s settings there’s nothing to go back to', async () => {
    serve(CHANGEABLE);
    open(aMe('super_admin'));

    await screen.findByRole('button', { name: 'Change service or address' });
    expect(screen.queryByRole('button', { name: 'Use the server’s settings' })).not.toBeInTheDocument();
  });
});

describe('EmailSettingsPage, ZeptoMail’s reports (ADR 0059)', () => {
  test('a super admin makes the key, which shows once with Copy', async () => {
    const seen = serve({ ...CHANGEABLE, reports: NOT_SET_UP });
    const { user } = open(aMe('super_admin'));

    const steps = await screen.findByRole('list', { name: 'Setting up the reports' });
    expect(within(steps).getAllByRole('listitem')).toHaveLength(5);
    expect(within(steps).getByLabelText('Webhook address')).toHaveValue('https://api.example.org/api/v1/webhooks/zeptomail');
    expect(steps).toHaveTextContent('Under Authorization key type X-Webhook-Key, and under Key value paste the key.');
    expect(steps).toHaveTextContent('Choose Send Test in ZeptoMail, then reload this page');
    await user.click(screen.getByRole('button', { name: 'Make a key' }));

    const dialog = await screen.findByRole('dialog', { name: 'The key for ZeptoMail’s reports' });
    // Named as ZeptoMail's two boxes are.
    expect(within(dialog).getByLabelText('Authorization key')).toHaveValue('X-Webhook-Key');
    expect(within(dialog).getByLabelText('Key value')).toHaveValue('new-key-1');
    await user.click(within(dialog).getByRole('button', { name: 'Copy Key value' }));
    expect(await navigator.clipboard.readText()).toBe('new-key-1');
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));

    expect(screen.queryByDisplayValue('new-key-1')).not.toBeInTheDocument();
    expect(await within(section('ZeptoMail’s reports')).findByText('Set up')).toBeInTheDocument();
    expect(seen.keys).toBe(1);
  });

  test('a new key asks first, since the one in use stops working', async () => {
    const seen = serve({ ...CHANGEABLE, reports: { ...SETTINGS.reports, last_at: '2026-12-20T08:30:00Z' } });
    const { user } = open(aMe('super_admin'));

    await user.click(await screen.findByRole('button', { name: 'Make a new key' }));
    const check = await screen.findByRole('alertdialog', { name: 'Make a new key?' });
    expect(check).toHaveTextContent('The one in use stops working at once');
    expect(seen.keys).toBe(0);
    await user.click(within(check).getByRole('button', { name: 'Make a new key' }));
    expect(await screen.findByRole('dialog', { name: 'The key for ZeptoMail’s reports' })).toBeInTheDocument();
  });

  test('says when the last report came, or that none has', async () => {
    serve({ reports: { ...SETTINGS.reports, last_at: '2026-12-20T08:30:00Z' } });
    const { unmount } = open();
    expect(await screen.findByText(/^Last report received .*20 Dec 2026.*9:30 am\.$/)).toBeInTheDocument();
    unmount();

    serve();
    open();
    expect(await screen.findByText('No report received yet: the first shows here once ZeptoMail sends it.')).toBeInTheDocument();
  });

  test('says when ZeptoMail can’t reach this copy of the app, or email doesn’t go through it', async () => {
    serve({ reports: { ...NOT_SET_UP, reachable: false } });
    const { unmount } = open();
    expect(await screen.findByText('ZeptoMail can’t reach this copy of the app')).toBeInTheDocument();
    expect(screen.getByText('A super admin sets them up here.')).toBeInTheDocument();
    unmount();

    serve({ ...CHANGEABLE, service: 'smtp' });
    open(aMe('super_admin'));
    expect(await screen.findByText(/so there are no reports to receive\.$/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Setting up the reports' })).not.toBeInTheDocument();
  });
});
