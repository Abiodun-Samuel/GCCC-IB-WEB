import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { aChurchProfile, aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The church's contact page (owner, 2026-12-30, ADR 0066), in the homepage's frame.
const FIRST = { timeout: 10_000 };

const CHURCH = aChurchProfile({
  address: '13 Ayo Oluwole Street',
  city: 'Ibadan',
  state: 'Oyo',
  contact_phone: '+2348031234567',
  whatsapp_phone: '+2348055550000',
  contact_email: 'hello@example.org',
  socials: [{ network: 'youtube', url: 'https://youtube.com/@gccc', label: 'YouTube' }],
});

const withChurch = (data) => server.use(http.get(`${API}/church/profile`, () => HttpResponse.json({ data })));
const withTimes = (data) => server.use(http.get(`${API}/public/service-times`, () => HttpResponse.json({ data })));

/** Answers the send with 201 and keeps each body sent. */
const acceptSends = () => {
  const sent = [];
  server.use(
    http.post(`${API}/public/form-responses`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ data: { status: 'received' } }, { status: 201 });
    }),
  );
  return sent;
};

const openPage = async (options = {}) => {
  const view = renderWithApp({ route: '/contact', ...options });
  await screen.findByRole('heading', { level: 1, name: 'Contact us' }, FIRST);
  await screen.findByRole('button', { name: 'Send message' }, FIRST);
  return view;
};

const page = () => screen.getByRole('main');
const details = () => screen.getByRole('region', { name: 'Talk to us' });
const form = () => screen.getByRole('region', { name: 'Send us a message' });

const fillIn = async (user) => {
  const fields = within(form());
  await user.type(fields.getByLabelText('First name'), 'Ada');
  await user.type(fields.getByLabelText('Last name'), 'Okafor');
  await user.type(fields.getByLabelText('Email'), 'ada@example.com');
  await user.type(fields.getByLabelText('Subject'), 'Visiting on Sunday');
  await user.type(fields.getByLabelText('Message'), 'Is there parking?');
};

describe('ContactPage', () => {
  test('says how to reach the church and when it meets, each once; where it is, is the footer’s, the same as everywhere', async () => {
    withChurch(CHURCH);
    withTimes([
      { name: 'Sunday service', mode: 'onsite', weekday: 0, starts_at: '08:00', ends_at: '10:30' },
      { name: 'Friday prayers', mode: 'online', weekday: 5, starts_at: '17:30', ends_at: null },
    ]);
    await openPage();

    const panel = within(details());
    expect(await panel.findByRole('link', { name: '0803 123 4567' })).toHaveAttribute('href', 'tel:+2348031234567');
    expect(panel.getByRole('link', { name: '0805 555 0000 (opens in a new tab)' })).toHaveAttribute('href', 'https://wa.me/2348055550000');
    expect(panel.getByRole('link', { name: 'hello@example.org' })).toHaveAttribute('href', 'mailto:hello@example.org');
    const times = within(await panel.findByRole('list', { name: 'Service times' }));
    expect(times.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Sunday serviceSundays, 8:00 am to 10:30 am',
      'Friday prayersFridays at 5:30 pm, online',
    ]);

    for (const name of ['0803 123 4567', 'hello@example.org']) expect(within(page()).getAllByRole('link', { name })).toHaveLength(1);
    expect(within(page()).queryByRole('link', { name: /^Get directions/ })).not.toBeInTheDocument();
    // The footer is the whole of it here too (owner, 2026-12-30: "same footer across board").
    const footer = within(screen.getByRole('contentinfo'));
    for (const name of ['0803 123 4567', 'hello@example.org', /^Get directions/]) expect(footer.getAllByRole('link', { name })).toHaveLength(1);
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
    expect(page().querySelector('iframe')).toBeNull();
  });

  test('takes them down to the map, where the footer says where it is', async () => {
    const { user } = await openPage();
    const visit = document.getElementById('visit');
    visit.scrollIntoView = vi.fn();

    await user.click(within(details()).getByRole('link', { name: 'See the map and directions' }));
    expect(visit.scrollIntoView).toHaveBeenCalled();
    expect(visit).toHaveFocus();
  });

  test('its headings go one level at a time', async () => {
    await openPage();
    expect(within(page()).getAllByRole('heading').map((heading) => `${heading.tagName} ${heading.textContent}`)).toEqual([
      'H1 Contact us',
      'H2 Talk to us',
      'H2 Send us a message',
    ]);
  });

  test('shows only what the church has: no WhatsApp or times without any', async () => {
    withChurch(aChurchProfile({ contact_email: 'hello@example.org' }));
    withTimes([]);
    await openPage();

    const panel = within(details());
    expect(await panel.findByRole('link', { name: 'hello@example.org' })).toBeInTheDocument();
    await waitFor(() => expect(panel.queryByText('Service times')).not.toBeInTheDocument());
    for (const term of ['Phone', 'WhatsApp']) expect(panel.queryByText(term)).not.toBeInTheDocument();
  });

  test('while the details load, a block stands in for each, and the form is there already', async () => {
    server.use(http.get(`${API}/church/profile`, () => new Promise(() => {})));
    await openPage();

    expect(details().querySelectorAll('[data-skeleton-row]')).toHaveLength(4);
    expect(within(form()).getByLabelText('Subject')).toBeInTheDocument();
  });

  test('when the details can’t load, it says so, and they can still write', async () => {
    server.use(http.get(`${API}/church/profile`, () => HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 })));
    await openPage();

    expect(await within(details()).findByText('Our phone and email can’t be shown just now. You can still write to us here.', {}, FIRST)).toBeInTheDocument();
    expect(within(form()).getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  test('sends the message, then thanks them, and can send another', async () => {
    const sent = acceptSends();
    const { user } = await openPage();

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Send message' }));

    const thanks = await screen.findByText('Thank you, Ada. Your message has reached the church.');
    expect(thanks).toHaveFocus();
    expect(screen.getByText('We’ll reply to the email address you gave.')).toBeInTheDocument();
    expect(sent).toEqual([
      {
        kind: 'contact',
        first_name: 'Ada',
        last_name: 'Okafor',
        email: 'ada@example.com',
        phone: null,
        subject: 'Visiting on Sunday',
        message: 'Is there parking?',
        website: '',
      },
    ]);

    await user.click(screen.getByRole('button', { name: 'Send another' }));
    expect(screen.getByLabelText('First name')).toHaveValue('');
    expect(screen.getByLabelText('Message')).toHaveValue('');
  });

  test('says what’s missing or wrong, and sends nothing; only the phone may be left out', async () => {
    const sent = acceptSends();
    const { user } = await openPage();

    await user.click(screen.getByRole('button', { name: 'Send message' }));
    for (const words of ['Enter your first name.', 'Enter your last name.', 'Enter your email address.', 'Enter a subject.', 'Write your message.']) {
      expect(await screen.findByText(words)).toBeInTheDocument();
    }
    expect(screen.queryByText('Enter your phone number.')).not.toBeInTheDocument();

    await fillIn(user);
    await user.type(screen.getByLabelText(/^Phone/), '123');
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText(/^Enter a valid/)).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  test('puts the server’s refusal on its field, and any other failure above the form, keeping what was typed', async () => {
    server.use(
      http.post(`${API}/public/form-responses`, () =>
        HttpResponse.json({ message: 'Invalid.', code: 'validation_failed', errors: { email: ['Enter a real email address.'] }, request_id: 'R' }, { status: 422 }),
      ),
    );
    const { user } = await openPage();
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText('Enter a real email address.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();

    server.use(
      http.post(`${API}/public/form-responses`, () =>
        HttpResponse.json({ message: 'Too many attempts.', code: 'too_many_requests', request_id: 'R' }, { status: 429 }),
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await within(form()).findByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveValue('Is there parking?');
  });

  test('fills in a signed-in person’s name, email and phone', async () => {
    await openPage({
      session: aSession(),
      me: aMe('worker', { account: { first_name: 'Kemi', last_name: 'Ade', email: 'kemi@example.org', phone: '+2348031234567' } }),
    });

    const fields = within(form());
    await waitFor(() => expect(fields.getByLabelText('First name')).toHaveValue('Kemi'));
    expect(fields.getByLabelText('Last name')).toHaveValue('Ade');
    expect(fields.getByLabelText('Email')).toHaveValue('kemi@example.org');
    expect(fields.getByLabelText(/^Phone/)).toHaveValue('0803 123 4567');
  });

  test('says how the details are used', async () => {
    await openPage();
    expect(within(form()).getByRole('link', { name: 'How we use your details (opens in a new tab)' })).toHaveAttribute('href', '/privacy');
  });
});
