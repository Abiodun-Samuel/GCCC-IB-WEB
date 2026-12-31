import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, someEmailChoices } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase E (spec 11): each account turns off the kinds of email it doesn't want; the bell stays.
const open = () => renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('worker') });

describe('EmailChoices', () => {
  test('lists each kind with a switch, and says the bell and account emails always stay', async () => {
    open();

    const section = await screen.findByRole('region', { name: 'Email notifications' });
    expect(await within(section).findByRole('switch', { name: 'Your people' })).toBeChecked();
    expect(within(section).getByRole('switch', { name: 'Church notices' })).toBeChecked();
    expect(within(section).getByRole('switch', { name: 'Your day and summaries' })).toBeChecked();
    expect(within(section).getByRole('switch', { name: 'Your units' })).toBeChecked();
    expect(section).toHaveTextContent('The bell always keeps them');
    expect(section).toHaveTextContent('about your own account');
  });

  test('turns one off and saves it', async () => {
    let saved = null;
    server.use(
      http.put(`${API}/me/email-choices`, async ({ request }) => {
        saved = await request.json();
        return HttpResponse.json({ data: someEmailChoices(saved.off) });
      }),
    );
    const { user } = open();

    const section = await screen.findByRole('region', { name: 'Email notifications' });
    await user.click(await within(section).findByRole('switch', { name: 'Your day and summaries' }));

    await waitFor(() => expect(saved).toEqual({ off: ['digests'] }));
    expect(await screen.findByText('Email choices saved')).toBeInTheDocument();
    expect(within(section).getByRole('switch', { name: 'Your day and summaries' })).not.toBeChecked();
  });

  test('mirrors its five rows while loading', async () => {
    server.use(http.get(`${API}/me/email-choices`, () => new Promise(() => {})));
    open();

    const section = await screen.findByRole('region', { name: 'Email notifications' });
    expect(section.querySelectorAll('[data-skeleton-row]')).toHaveLength(5);
  });
});
