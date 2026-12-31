import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aNewsletterOverview, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The mailbox newsletters leave from (ADR 0067): super admins only.
const OFF = { set_up: false, read_at: null, problem: null };
const ON = { set_up: true, read_at: null, problem: null };
const NONE = { address: null, host: null, port: null, has_password: false, daily_limit: 100, reports: OFF };
const MAILBOX = { address: 'newsletter@example.org', host: 'smtp.hostinger.com', port: 465, has_password: true, daily_limit: 100, reports: OFF };

function serve({ mailbox = MAILBOX, onChange, onKey } = {}) {
  const seen = { asked: 0, body: null, removed: false, keys: [] };
  let current = mailbox;
  server.use(
    http.get(`${API}/newsletters/overview`, () =>
      HttpResponse.json({ data: aNewsletterOverview({ mailbox: { ready: current.address !== null, address: current.address, daily_limit: current.daily_limit, left_today: 60, reports: current.reports } }) }),
    ),
    http.get(`${API}/newsletters`, () => HttpResponse.json(paginated([]))),
    http.get(`${API}/newsletter-mailbox`, () => {
      seen.asked += 1;
      return HttpResponse.json({ data: current });
    }),
    http.put(`${API}/newsletter-mailbox`, async ({ request }) => {
      seen.body = await request.json();
      if (onChange) return onChange();
      current = { ...current, ...seen.body, password: undefined, has_password: true };
      return HttpResponse.json({ data: current });
    }),
    http.put(`${API}/newsletter-mailbox/reports-key`, async ({ request }) => {
      seen.keys.push(await request.json());
      if (onKey) return onKey();
      current = { ...current, reports: ON };
      return HttpResponse.json({ data: current });
    }),
    http.delete(`${API}/newsletter-mailbox/reports-key`, () => {
      seen.keys.push('removed');
      current = { ...current, reports: OFF };
      return HttpResponse.json({ data: current });
    }),
    http.delete(`${API}/newsletter-mailbox`, () => {
      seen.removed = true;
      current = NONE;
      return HttpResponse.json({ data: current });
    }),
  );
  return seen;
}

const open = (role = 'super_admin') => renderWithApp({ route: '/dashboard/newsletter?tab=settings', session: aSession(), me: aMe(role) });
const section = () => screen.findByRole('region', { name: 'The newsletter’s mailbox' });

describe('the newsletter’s settings', () => {
  test('a super admin adds the mailbox, with Hostinger’s details filled in', async () => {
    const seen = serve({ mailbox: NONE });
    const { user } = open();
    await user.click(await within(await section()).findByRole('button', { name: 'Add the mailbox' }));

    const form = within(await screen.findByRole('dialog', { name: 'The newsletter’s mailbox' }));
    expect(form.getByLabelText('Mail server')).toHaveValue('smtp.hostinger.com');
    await user.click(form.getByRole('button', { name: 'Test and save' }));
    expect(await form.findByText('Enter the mailbox’s address.')).toBeInTheDocument();
    expect(form.getByText('Enter the mailbox’s password.')).toBeInTheDocument();
    expect(seen.body).toBeNull();

    await user.type(form.getByLabelText('Email address'), 'newsletter@example.org');
    await user.type(form.getByLabelText('Password'), 'a secret');
    await user.click(form.getByRole('button', { name: 'Test and save' }));

    await waitFor(() => expect(seen.body).toEqual({ address: 'newsletter@example.org', host: 'smtp.hostinger.com', port: 465, password: 'a secret', daily_limit: 100 }));
    expect(await screen.findByText('Saved. The test email was accepted, so newsletters go from this mailbox now.')).toBeInTheDocument();
    expect(await within(await section()).findByText('newsletter@example.org')).toBeInTheDocument();
  });

  test('a password left empty isn’t sent, so the one in use stays', async () => {
    const seen = serve();
    const { user } = open();
    await user.click(await within(await section()).findByRole('button', { name: 'Change the mailbox' }));
    const form = within(await screen.findByRole('dialog', { name: 'The newsletter’s mailbox' }));
    const limit = form.getByRole('textbox', { name: 'Most emails in 24 hours' });
    await user.clear(limit);
    await user.type(limit, '1000');
    await user.click(form.getByRole('button', { name: 'Test and save' }));

    await waitFor(() => expect(seen.body).toEqual({ address: 'newsletter@example.org', host: 'smtp.hostinger.com', port: 465, daily_limit: 1000 }));
  });

  test('a refusal says why, and keeps what was typed', async () => {
    serve({ onChange: () => HttpResponse.json({ message: 'The test email wasn’t accepted: wrong password.', code: 'email_connection_refused' }, { status: 422 }) });
    const { user } = open();
    await user.click(await within(await section()).findByRole('button', { name: 'Change the mailbox' }));
    const form = within(await screen.findByRole('dialog', { name: 'The newsletter’s mailbox' }));
    await user.click(form.getByRole('button', { name: 'Test and save' }));
    expect(await form.findByText('The test email wasn’t accepted: wrong password.')).toBeInTheDocument();
    expect(form.getByLabelText('Email address')).toHaveValue('newsletter@example.org');
  });

  test('removing it asks first', async () => {
    const seen = serve();
    const { user } = open();
    await user.click(await within(await section()).findByRole('button', { name: 'Remove' }));
    await user.click(within(await screen.findByRole('alertdialog', { name: 'Remove the newsletter’s mailbox?' })).getByRole('button', { name: 'Remove the mailbox' }));
    await waitFor(() => expect(seen.removed).toBe(true));
    expect(await within(await section()).findByRole('button', { name: 'Add the mailbox' })).toBeInTheDocument();
  });

  test('an admin sees where newsletters come from and who changes it, and the server’s details aren’t asked for', async () => {
    const seen = serve();
    open('admin');
    const box = within(await section());
    expect(await box.findByText('newsletter@example.org')).toBeInTheDocument();
    expect(box.getByText('100 in any 24 hours. 60 left just now.')).toBeInTheDocument();
    expect(box.getByText('Only a super admin can change this.')).toBeInTheDocument();
    expect(box.queryByRole('button')).not.toBeInTheDocument();
    expect(seen.asked).toBe(0);
  });

  test('has the sign-up’s link, to share', async () => {
    serve();
    open('admin');
    expect(await screen.findByRole('textbox', { name: 'Sign-up link' })).toHaveValue(`${window.location.origin}/#newsletter`);
  });
});

describe('addresses that don’t work (ADR 0069)', () => {
  const part = () => screen.findByRole('region', { name: 'Addresses that don’t work' });
  const KEY = { name: 'Hostinger’s key' };

  test('a super admin turns the check on with a key from Hostinger, tried before it’s saved', async () => {
    const seen = serve();
    const { user } = open();
    const box = within(await part());
    expect(await box.findByText('Not set up')).toBeInTheDocument();
    await user.click(box.getByRole('button', { name: 'Enter the key' }));

    const form = within(await screen.findByRole('dialog', KEY));
    expect(form.getByText('newsletter@example.org')).toBeInTheDocument();
    await user.click(form.getByRole('button', { name: 'Check and save' }));
    expect(await form.findByText('Enter the key.')).toBeInTheDocument();
    expect(seen.keys).toEqual([]);

    await user.type(form.getByLabelText('Key'), 'made-up-key');
    await user.click(form.getByRole('button', { name: 'Check and save' }));
    await waitFor(() => expect(seen.keys).toEqual([{ key: 'made-up-key' }]));
    expect(await screen.findByText('Saved. The newsletter’s mailbox is checked every 15 minutes now.')).toBeInTheDocument();
    expect(await box.findByText('Set up')).toBeInTheDocument();
    expect(box.getByText('It hasn’t been read yet.')).toBeInTheDocument();
    expect(screen.queryByText('made-up-key')).not.toBeInTheDocument();
  });

  test('a key Hostinger refuses says why, beside it', async () => {
    serve({ onKey: () => HttpResponse.json({ message: 'Invalid.', code: 'validation_failed', errors: { key: ['This key doesn’t open newsletter@example.org. Make one that includes that mailbox.'] } }, { status: 422 }) });
    const { user } = open();
    await user.click(await within(await part()).findByRole('button', { name: 'Enter the key' }));
    const form = within(await screen.findByRole('dialog', KEY));
    await user.type(form.getByLabelText('Key'), 'other');
    await user.click(form.getByRole('button', { name: 'Check and save' }));
    expect(await form.findByText(/doesn’t open newsletter@example.org/)).toBeInTheDocument();
  });

  test('says when it was last read, and what stopped it', async () => {
    serve({ mailbox: { ...MAILBOX, reports: { set_up: true, read_at: '2026-12-30T09:00:00Z', problem: 'Hostinger didn’t accept the key. Make a new one and enter it here.' } } });
    open();
    const box = within(await part());
    expect(await box.findByText('Last read 30 Dec 2026, 10:00 am.')).toBeInTheDocument();
    expect(box.getByText('Hostinger didn’t accept the key. Make a new one and enter it here.')).toBeInTheDocument();
    expect(box.getByRole('button', { name: 'Change the key' })).toBeInTheDocument();
  });

  test('stops after asking', async () => {
    const seen = serve({ mailbox: { ...MAILBOX, reports: ON } });
    const { user } = open();
    await user.click(await within(await part()).findByRole('button', { name: 'Stop checking' }));
    await user.click(within(await screen.findByRole('alertdialog', { name: 'Stop checking for addresses that don’t work?' })).getByRole('button', { name: 'Stop checking' }));
    await waitFor(() => expect(seen.keys).toEqual(['removed']));
    expect(await within(await part()).findByText('Not set up')).toBeInTheDocument();
  });

  test('needs the mailbox first', async () => {
    serve({ mailbox: NONE });
    open();
    const box = within(await part());
    expect(await box.findByText('Add the newsletter’s mailbox first.')).toBeInTheDocument();
    expect(box.queryByRole('button')).not.toBeInTheDocument();
  });

  test('an admin sees whether it’s on, and who changes it', async () => {
    serve({ mailbox: { ...MAILBOX, reports: ON } });
    open('admin');
    const box = within(await part());
    expect(await box.findByText('Set up')).toBeInTheDocument();
    expect(box.getByText('Only a super admin can change this.')).toBeInTheDocument();
    expect(box.queryByRole('button')).not.toBeInTheDocument();
  });

  test('while it loads, each part keeps its place', async () => {
    serve();
    server.use(http.get(`${API}/newsletters/overview`, () => new Promise(() => {})));
    open('admin');
    const mailbox = await section();
    expect(mailbox.querySelectorAll('[data-skeleton-row]')).toHaveLength(2);
    expect((await part()).querySelectorAll('[data-skeleton-row]')).toHaveLength(1);
  });
});

describe('Settings → Newsletter settings (owner, 2026-12-31)', () => {
  test('is the same settings on a page of their own, and says which emails go which way', async () => {
    serve();
    renderWithApp({ route: '/dashboard/settings/newsletter', session: aSession(), me: aMe('admin') });
    expect(await screen.findByRole('heading', { level: 1, name: 'Newsletter settings' })).toBeInTheDocument();
    const box = within(await section());
    expect(await box.findByText('newsletter@example.org')).toBeInTheDocument();
    expect(box.getByText(/through Hostinger/)).toBeInTheDocument();
    expect(box.getByRole('link', { name: 'Email settings' })).toHaveAttribute('href', '/dashboard/settings/email');
    expect(await screen.findByRole('textbox', { name: 'Sign-up link' })).toBeInTheDocument();
  });

  test('isn’t for anyone who doesn’t run the church', async () => {
    serve();
    renderWithApp({ route: '/dashboard/settings/newsletter', session: aSession(), me: aMe('worker') });
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Newsletter settings' })).not.toBeInTheDocument());
    expect(screen.queryByRole('region', { name: 'The newsletter’s mailbox' })).not.toBeInTheDocument();
  });
});
