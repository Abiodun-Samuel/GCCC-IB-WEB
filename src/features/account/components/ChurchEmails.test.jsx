import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase Q (the owner, 2026-12-17): someone who used "Stop these emails" gets them again from their own profile.
const open = () => renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('worker') });
const theSection = () => screen.findByRole('region', { name: 'Emails from the church' });
const answer = (on, stopped_at = null) => HttpResponse.json({ data: { on, stopped_at } });

describe('ChurchEmails', () => {
  test('is on, and says what it covers', async () => {
    open();

    const section = await theSection();
    expect(await within(section).findByRole('switch', { name: 'Get the church’s emails' })).toBeChecked();
    expect(section).toHaveTextContent('Welcomes, messages, birthday wishes and news of events you registered for.');
    expect(section).not.toHaveTextContent('You stopped');
  });

  test('says when they stopped them, and turns them on again', async () => {
    let saved = null;
    server.use(
      http.get(`${API}/me/church-emails`, () => answer(false, '2026-12-03T10:00:00Z')),
      http.put(`${API}/me/church-emails`, async ({ request }) => {
        saved = await request.json();
        return answer(true);
      }),
    );
    const { user } = open();

    const section = await theSection();
    const control = await within(section).findByRole('switch', { name: 'Get the church’s emails' });
    expect(control).not.toBeChecked();
    expect(section).toHaveTextContent('You stopped these on 3 Dec 2026. Turn them on to get them again.');

    await user.click(control);

    await waitFor(() => expect(saved).toEqual({ on: true }));
    expect(await screen.findByText('You’ll get the church’s emails again')).toBeInTheDocument();
    expect(within(section).getByRole('switch', { name: 'Get the church’s emails' })).toBeChecked();
    expect(section).not.toHaveTextContent('You stopped');
  });

  test('turns them off, and says what went wrong when it can’t', async () => {
    server.use(http.put(`${API}/me/church-emails`, () => answer(false, '2026-12-17T09:00:00Z'), { once: true }));
    const { user } = open();

    const section = await theSection();
    await user.click(await within(section).findByRole('switch', { name: 'Get the church’s emails' }));
    expect(await screen.findByText('The church’s emails stopped')).toBeInTheDocument();

    server.use(http.put(`${API}/me/church-emails`, () => HttpResponse.json({ message: 'That couldn’t be saved.' }, { status: 409 })));
    await user.click(within(section).getByRole('switch', { name: 'Get the church’s emails' }));
    expect(await screen.findByText('That couldn’t be saved.')).toBeInTheDocument();
    expect(within(section).getByRole('switch', { name: 'Get the church’s emails' })).not.toBeChecked();
  });

  test('mirrors its row while loading, and offers a retry', async () => {
    server.use(http.get(`${API}/me/church-emails`, () => new Promise(() => {})));
    const { unmount } = open();
    expect((await theSection()).querySelectorAll('[data-skeleton-row]')).toHaveLength(1);
    unmount();

    server.use(http.get(`${API}/me/church-emails`, () => HttpResponse.json({ message: 'Server error' }, { status: 500 })));
    open();
    expect(await within(await theSection()).findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
