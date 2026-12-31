import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { readSession } from '@/lib/api/token';
import { aMe } from '@/test/fixtures';
import { titleIconsOf } from '@/test/queries';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const asStaff = () => renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('worker') });

const answer = (method, path, status, body) => {
  const seen = { body: null, calls: 0 };
  server.use(
    http[method](`${API}${path}`, async ({ request }) => {
      seen.calls += 1;
      seen.body = request.method === 'POST' && status === 204 ? null : await request.json().catch(() => null);
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json(body, { status });
    }),
  );
  return seen;
};

async function changePassword(user, current = 'the old password') {
  await user.type(await screen.findByLabelText('Current password'), current);
  await user.type(screen.getByLabelText('New password'), 'a brand new password');
  await user.type(screen.getByLabelText('Type it again'), 'a brand new password');
  await user.click(screen.getByRole('button', { name: 'Change password' }));
}

describe('the account page layout', () => {
  test('is in sections, each with its title beside it: details, units, photo, emails, password, sign out (2D item 1; phase E)', async () => {
    renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('admin') });
    await screen.findByRole('heading', { level: 1, name: 'My profile' });

    const sections = screen.getAllByRole('region').map((region) => region.getAttribute('aria-labelledby') && within(region).getAllByRole('heading')[0].textContent);
    expect(sections).toEqual(['Your details', 'Units', 'Photo', 'Emails from the church', 'Email notifications', 'Password', 'Sign out']);
  });

  test('each section’s title has its round icon (design A)', async () => {
    renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('admin') });
    await screen.findByRole('heading', { level: 1, name: 'My profile' });

    for (const name of ['Your details', 'Units', 'Photo', 'Emails from the church', 'Email notifications', 'Password', 'Sign out']) {
      expect(titleIconsOf(screen.getByRole('region', { name })), name).toHaveLength(1);
    }
  });
});

describe('AccountPage for staff', () => {
  test('shows the account, with the phone in local form', async () => {
    asStaff();

    expect(await screen.findByRole('heading', { level: 1, name: 'My profile' })).toBeInTheDocument();
    expect(screen.getByText('Your details, the units you serve in, your photo and password.')).toBeInTheDocument();
    // Email is shown, locked: only an admin changes it (2D item 1).
    const email = screen.getByLabelText('Email');
    expect(email).toHaveValue('ada@example.com');
    expect(email).toHaveAttribute('readonly');
    expect(email).toHaveAccessibleDescription('Only your church admin can change it.');
    expect(screen.getByLabelText('First name')).toHaveValue('Ada');
    expect(screen.getByLabelText('Last name')).toHaveValue('Obi');
    expect(screen.getByLabelText('Phone (optional)')).toHaveValue('0803 123 4567');
  });

  test('saving the profile PATCHes /me, says Profile saved and updates the header', async () => {
    const seen = answer('patch', '/me', 200, {
      data: aMe('worker', { account: { name: 'Ada N. Obi', first_name: 'Ada N.', last_name: 'Obi', phone: '+2348091234567' } }),
    });
    const { user } = asStaff();

    const first = await screen.findByLabelText('First name');
    await user.clear(first);
    await user.type(first, 'Ada N.');
    const phone = screen.getByLabelText('Phone (optional)');
    await user.clear(phone);
    await user.type(phone, '0809 123 4567');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(await screen.findByText('Profile saved')).toBeInTheDocument();
    expect(seen.body).toMatchObject({ first_name: 'Ada N.', last_name: 'Obi', phone: '+2348091234567' });
    expect(seen.body).not.toHaveProperty('email');
    expect(screen.getByRole('button', { name: 'Account menu: Ada N. Obi' })).toBeInTheDocument();
  });

  test('a blank phone is saved as none', async () => {
    const seen = answer('patch', '/me', 200, { data: aMe('worker', { account: { phone: null } }) });
    const { user } = asStaff();

    await user.clear(await screen.findByLabelText('Phone (optional)'));
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    await waitFor(() => expect(seen.body).toMatchObject({ first_name: 'Ada', last_name: 'Obi', phone: null }));
  });

  test('saves WhatsApp, date of birth and the home address with the rest (2D item 1)', async () => {
    const seen = answer('patch', '/me', 200, { data: aMe('worker', { account: { city: 'Ibadan' } }) });
    const { user } = asStaff();

    await user.type(await screen.findByLabelText('WhatsApp (optional)'), '0803 765 4321');
    await user.click(screen.getByRole('button', { name: /Day/ }));
    await user.click(await screen.findByRole('option', { name: '7' }));
    await user.click(screen.getByRole('button', { name: /Month/ }));
    await user.click(await screen.findByRole('option', { name: 'March' }));
    await user.type(screen.getByLabelText('Street address (optional)'), '12 Ring Road');
    await user.type(screen.getByLabelText('City or town (optional)'), 'Ibadan');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    await waitFor(() =>
      expect(seen.body).toMatchObject({
        whatsapp: '+2348037654321',
        gender: 'female',
        birth_day: 7,
        birth_month: 3,
        birth_year: null,
        address: '12 Ring Road',
        city: 'Ibadan',
        area: null,
      }),
    );
  });

  test('lists the units they serve in with their place, read-only: their unit leaders add them (ADR 0022)', async () => {
    renderWithApp({
      route: '/dashboard/profile',
      session: aSession(),
      me: aMe('worker', {
        account: {
          units: [
            { id: 'U1', name: 'Media', kind: null, position: 'assistant' },
            { id: 'U2', name: 'Follow-up', kind: 'follow_up', position: 'member' },
          ],
        },
      }),
    });

    const section = await screen.findByRole('region', { name: 'Units' });
    expect(within(section).getByText('Your unit leaders add you.')).toBeInTheDocument();
    expect(within(section).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Media (Assistant leader)',
      'Follow-up (Member)',
    ]);
    expect(within(section).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(section).queryByRole('button')).not.toBeInTheDocument();
  });

  test('says when they’re in no unit yet', async () => {
    asStaff();

    const section = await screen.findByRole('region', { name: 'Units' });
    expect(within(section).getByText('Not in a unit yet.')).toBeInTheDocument();
  });

  test('a phone that isn’t valid for the church’s country makes no request', async () => {
    const seen = answer('patch', '/me', 200, { data: aMe('worker') });
    const { user } = asStaff();

    const phone = await screen.findByLabelText('Phone (optional)');
    await user.clear(phone);
    await user.type(phone, '12345');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(
      await screen.findByText('Enter a valid Nigeria phone number, or start with + and the country code.'),
    ).toBeInTheDocument();
    expect(seen.calls).toBe(0);
  });

  test('a wrong current password shows the server’s message under Current password', async () => {
    const message = 'That isn’t your current password.';
    answer('put', '/me/password', 422, {
      message,
      code: 'validation_failed',
      errors: { current_password: [message] },
      request_id: 'R',
    });
    const { user } = asStaff();

    await changePassword(user);

    await waitFor(() =>
      expect(screen.getByLabelText('Current password')).toHaveAccessibleDescription(message),
    );
  });

  test('changing the password signs out here and asks to sign in again', async () => {
    const seen = answer('put', '/me/password', 204);
    const { router, user } = asStaff();

    await changePassword(user);

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(await screen.findByText('Password changed. Sign in again.')).toBeInTheDocument();
    expect(seen.body).toEqual({
      current_password: 'the old password',
      password: 'a brand new password',
      password_confirmation: 'a brand new password',
    });
    expect(readSession()).toBeNull();
  });

  test('Sign out on all devices asks first, then signs out everywhere', async () => {
    const seen = answer('post', '/auth/sign-out-everywhere', 204);
    const { router, user } = asStaff();

    await user.click(await screen.findByRole('button', { name: 'Sign out on all devices' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Sign out on all devices?' });
    await user.click(within(dialog).getByRole('button', { name: 'Sign out everywhere' }));

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(seen.calls).toBe(1);
    expect(readSession()).toBeNull();
    expect(await screen.findByText('You’re signed out.')).toBeInTheDocument();
  });

  test('Sign out shows that it’s working, and stays put with a message when the server can’t be reached (2F item 2)', async () => {
    server.use(http.post(`${API}/auth/sign-out`, () => HttpResponse.error()));
    const { router, user } = asStaff();

    await user.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText('We couldn’t sign you out. Check your connection and try again.')).toBeInTheDocument();
    expect(pathOf(router)).toBe('/dashboard/profile');
    expect(readSession()).not.toBeNull();
  });

  test('Sign out signs out this device', async () => {
    const seen = answer('post', '/auth/sign-out', 204);
    const { router, user } = asStaff();

    await user.click(await screen.findByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(seen.calls).toBe(1);
  });
});

describe('AccountPage for a super admin (phase A)', () => {
  test('is the same page as anyone’s: their details, units, password and the all-devices sign-out', async () => {
    const seen = answer('put', '/me/password', 204);
    const { router, user } = renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('super_admin') });

    expect(await screen.findByRole('heading', { level: 1, name: 'My profile' })).toBeInTheDocument();
    expect(screen.getByLabelText('First name')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByText(/Super admin/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out on all devices' })).toBeInTheDocument();

    await changePassword(user);

    await waitFor(() => expect(pathOf(router)).toBe('/sign-in'));
    expect(seen.calls).toBe(1);
  });
});
