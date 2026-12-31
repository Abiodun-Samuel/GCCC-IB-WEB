import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { anEvent } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// An event's public page (item 9), in the homepage's frame.
const FIRST = { timeout: 10_000 };
const SLUG = 'carol-night-ab12cd';
const showing = (event) => server.use(http.get(`${API}/public/events/${SLUG}`, () => HttpResponse.json({ data: event })));

describe('PublicEventPage', () => {
  test('a visitor registers with their names, phone, an email if they like, and the question', async () => {
    showing(anEvent({ registered: undefined, local: undefined, registrations_count: undefined }));
    const sent = [];
    server.use(
      http.post(`${API}/public/events/${SLUG}/registrations`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: { status: 'registered' } }, { status: 201 });
      }),
    );
    const { user } = renderWithApp({ route: `/events/${SLUG}` });

    expect(await screen.findByRole('heading', { level: 1, name: 'Carol Night' }, FIRST)).toBeInTheDocument();
    const panel = screen.getByRole('region', { name: 'Registration' });
    await user.type(within(panel).getByLabelText('First name'), 'Ada');
    await user.type(within(panel).getByLabelText('Last name'), 'Okafor');
    await user.type(within(panel).getByLabelText('Phone'), '0803 123 4567');
    await user.click(within(panel).getByRole('radio', { name: 'First' }));
    await user.click(within(panel).getByRole('button', { name: 'Register' }));

    expect(await within(panel).findByText('Thank you, Ada. You’re registered for Carol Night.')).toBeInTheDocument();
    expect(sent).toEqual([{ first_name: 'Ada', last_name: 'Okafor', phone: '0803 123 4567', email: null, answers: { service: 'First' }, website: '' }]);
    // No email given, so none is promised (phase P).
    expect(within(panel).queryByText(/confirmation/)).not.toBeInTheDocument();
  });

  test('the form says what the email is for, and the thanks names the address the confirmation goes to (phase P)', async () => {
    showing(anEvent({ registered: undefined, local: undefined, registrations_count: undefined, questions: [] }));
    server.use(http.post(`${API}/public/events/${SLUG}/registrations`, () => HttpResponse.json({ data: { status: 'registered' } }, { status: 201 })));
    const { user } = renderWithApp({ route: `/events/${SLUG}` });

    const panel = await screen.findByRole('region', { name: 'Registration' }, FIRST);
    await user.type(within(panel).getByLabelText('First name'), 'Ada');
    await user.type(within(panel).getByLabelText('Last name'), 'Okafor');
    await user.type(within(panel).getByLabelText('Phone'), '0803 123 4567');
    const email = within(panel).getByRole('textbox', { name: /Email/ });
    expect(email).toHaveAccessibleDescription('For your confirmation and emails about this event.');
    expect(within(panel).getByRole('link', { name: 'How we use your details (opens in a new tab)' })).toHaveAttribute('target', '_blank');
    await user.type(email, 'ada@example.com');
    await user.click(within(panel).getByRole('button', { name: 'Register' }));

    expect(await within(panel).findByText(/You’re registered for Carol Night\. We’re sending a confirmation to ada@example\.com\./)).toBeInTheDocument();
  });

  test('a visitor sees which service it is, without its meeting link (phase O)', async () => {
    showing(anEvent({ registered: undefined, local: undefined, registrations_count: undefined, service: { name: 'Friday prayer', mode: 'online' } }));
    renderWithApp({ route: `/events/${SLUG}` });

    expect(await screen.findByText('Friday prayer (online)', {}, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Join online/ })).not.toBeInTheDocument();
  });

  test('the public page has the website’s hero over its facts card, not the dashboard’s banner (design A)', async () => {
    showing(anEvent({ registered: undefined, local: undefined, registrations_count: undefined }));
    renderWithApp({ route: `/events/${SLUG}` });

    await screen.findByText('The church hall', {}, FIRST);
    expect(document.querySelector('.bg-feature')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).closest('header').querySelector('[data-logo-waves]')).not.toBeNull();
    const facts = screen.getByText('Time', { selector: 'dt' }).closest('dl');
    expect([...facts.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Day', 'Time', 'Where']);
    expect(screen.getByText('About this event').closest('section').querySelector('.bg-primary-100')).toBeNull();
  });

  test('a members-only event asks a visitor to sign in', async () => {
    showing(anEvent({ registration: { mode: 'members', state: 'members', opens_at: null, closes_at: '2026-12-20T17:00:00Z' } }));
    renderWithApp({ route: `/events/${SLUG}` });

    const panel = await screen.findByRole('region', { name: 'Registration' }, FIRST);
    expect(within(panel).getByText('This event is for members. Sign in to register.')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
  });

  test('while it loads, the hero stands in for its title, over the details', async () => {
    server.use(http.get(`${API}/public/events/${SLUG}`, () => new Promise(() => {})));
    renderWithApp({ route: `/events/${SLUG}` });

    await waitFor(() => expect(document.querySelector('[data-hero-title-skeleton]')).not.toBeNull(), FIRST);
    expect(document.querySelectorAll('[data-fact-skeleton]')).toHaveLength(3);
  });

  test('a link to nothing says so, with the way home', async () => {
    server.use(http.get(`${API}/public/events/${SLUG}`, () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })));
    renderWithApp({ route: `/events/${SLUG}` });

    expect(await screen.findByRole('heading', { name: 'This event isn’t here' }, FIRST)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('link', { name: 'Go to the homepage' })).toHaveAttribute('href', '/'));
  });

  test('Sign in, for a members-only event, comes back to the event', async () => {
    showing(anEvent({ registration: { mode: 'members', state: 'members', opens_at: null, closes_at: '2026-12-20T17:00:00Z' } }));
    const { user, router } = renderWithApp({ route: `/events/${SLUG}` });

    await user.click(within(await screen.findByRole('region', { name: 'Registration' }, FIRST)).getByRole('link', { name: 'Sign in' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
    expect(router.state.location.state).toMatchObject({ from: `/events/${SLUG}` });
  });
});
