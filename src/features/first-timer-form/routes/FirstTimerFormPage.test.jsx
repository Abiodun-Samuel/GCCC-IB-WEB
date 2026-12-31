import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aFollowUpLeader } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Phase A: one church, so the form has one address.
const ROUTE = '/first-timer';
const q = (key, section, required = true) => ({ key, section, required });
// The church's layout as the public form gets it (2D item 4): shown questions only, required or not.
const ALL = [
  q('gender', 'about'),
  q('home_address', 'home', false),
  q('birthday', 'about', false),
  q('occupation', 'about', false),
  q('student', 'about', false),
  q('born_again', 'next', false),
  q('heard_about', 'visit', false),
  q('invited_by', 'visit', false),
  q('service_feedback', 'visit', false),
  q('prayer_request', 'next', false),
  q('membership_interest', 'next', false),
  q('whatsapp_group', 'next', false),
];
const SERVICE = { key: 'custom_01jservice', section: 'visit', required: true, type: 'choice', label: 'Which service did you attend?', options: ['First', 'Second'] };
const CHURCH = { name: 'GCCC Ojodu', logo_url: null, country_code: 'NG', city: 'Lagos', timezone: 'Africa/Lagos', links: [] };

const serveForm = ({ church = CHURCH, questions = ALL } = {}) =>
  server.use(http.get(`${API}/public/first-timer-form`, () => HttpResponse.json({ data: { church, questions } })));

const answerSend = (status = 201, body = { data: { status: 'received' } }) => {
  const seen = { body: null };
  server.use(
    http.post(`${API}/public/first-timer-form`, async ({ request }) => {
      seen.body = await request.json();
      return HttpResponse.json(body, { status });
    }),
  );
  return seen;
};

/** The step's heading (the step's section title). */
const stepHeading = (name) => screen.findByRole('heading', { level: 2, name });

async function fillAboutYou(user) {
  await user.type(await screen.findByLabelText('First name'), 'Ada');
  await user.type(screen.getByLabelText('Last name (optional)'), 'Okafor');
  await user.type(screen.getByLabelText('Phone'), '0803 123 4567');
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  await user.click(screen.getByRole('radio', { name: 'Female' }));
}

const next = (user) => user.click(screen.getByRole('button', { name: 'Next' }));

describe('FirstTimerFormPage, one step at a time (2D item 4)', () => {
  afterEach(() => vi.useRealTimers());

  test('starts on About you with its progress, and goes only to steps with something to ask', async () => {
    serveForm({ questions: [q('gender', 'about'), q('prayer_request', 'next', false)] });
    const { user } = renderWithApp({ route: ROUTE });

    expect(await stepHeading('About you')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Step 1 of 2' })).toHaveAttribute('aria-valuenow', '1');
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send' })).not.toBeInTheDocument();

    await fillAboutYou(user);
    await next(user);

    const heading = await stepHeading('Next steps');
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByRole('progressbar', { name: 'Step 2 of 2' })).toBeInTheDocument();
    expect(screen.getByText(/By sending this form you agree that GCCC Ojodu may contact you/)).toBeInTheDocument();
    // In a new tab, so the filled-in form stays (phase P).
    expect(screen.getByRole('link', { name: 'How we use your details (opens in a new tab)' })).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  test('Next checks the step’s required answers first, and Back keeps what was typed', async () => {
    serveForm({ questions: [q('gender', 'about'), q('prayer_request', 'next', false)] });
    const { user } = renderWithApp({ route: ROUTE });

    await stepHeading('About you');
    await next(user);
    expect(await screen.findByText('Enter your first name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your phone number.')).toBeInTheDocument();
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Choose one.')).toBeInTheDocument();

    await fillAboutYou(user);
    await next(user);
    await stepHeading('Next steps');
    await user.click(screen.getByRole('button', { name: 'Back' }));

    await stepHeading('About you');
    expect(screen.getByLabelText('First name')).toHaveValue('Ada');
  });

  test('marks the answers the church made optional, and only those', async () => {
    serveForm({ questions: [q('gender', 'about'), q('occupation', 'about', false)] });
    renderWithApp({ route: ROUTE });

    await stepHeading('About you');
    expect(screen.getByLabelText('Occupation (optional)')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Gender' })).toBeInTheDocument();
  });

  test('sends every answer, the church’s own under custom, the city starting as the church’s, and no date of visit', async () => {
    serveForm({ questions: [...ALL, SERVICE] });
    const seen = answerSend();
    const { user } = renderWithApp({ route: ROUTE });

    await fillAboutYou(user);
    await next(user);
    await stepHeading('Where you live');
    expect(screen.getByLabelText('City or town (optional)')).toHaveValue('Lagos');
    await user.type(screen.getByLabelText('Street address (optional)'), '12 Ring Road');
    await next(user);
    await stepHeading('Your visit');
    expect(screen.queryByLabelText(/Date of visit/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Second' }));
    await next(user);
    await stepHeading('Next steps');
    await user.type(screen.getByLabelText('Prayer request (optional)'), 'For my exams');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body).toMatchObject({
      first_name: 'Ada',
      last_name: 'Okafor',
      phone: '+2348031234567',
      email: 'ada@example.com',
      gender: 'female',
      address: '12 Ring Road',
      city: 'Lagos',
      prayer_request: 'For my exams',
      custom: { custom_01jservice: 'Second' },
    });
    expect(seen.body).not.toHaveProperty('visit_date');
  });

  test('the second click of a double-click on Next doesn’t send from the last step (2D final review)', async () => {
    serveForm({ questions: [q('gender', 'about'), q('prayer_request', 'next', false)] });
    const seen = answerSend();
    const { user } = renderWithApp({ route: ROUTE });

    await fillAboutYou(user);
    await next(user);
    await stepHeading('Next steps');
    // Send appears where Next was: a double-click's second click (detail 2) lands on it.
    fireEvent.click(screen.getByRole('button', { name: 'Send' }), { detail: 2 });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(seen.body).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(seen.body).not.toBeNull());
  });

  test('a server error on an earlier step takes them back to it', async () => {
    serveForm({ questions: [q('gender', 'about'), q('prayer_request', 'next', false)] });
    answerSend(422, { message: 'Invalid.', code: 'validation_failed', errors: { phone: ['Enter a valid phone number.'] } });
    const { user } = renderWithApp({ route: ROUTE });

    await fillAboutYou(user);
    await next(user);
    await stepHeading('Next steps');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await stepHeading('About you')).toBeInTheDocument();
    expect(await screen.findByText('Enter a valid phone number.')).toBeInTheDocument();
  });

  test('says the form isn’t open when the API can’t find it', async () => {
    server.use(
      http.get(`${API}/public/first-timer-form`, () =>
        HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 }),
      ),
    );
    renderWithApp({ route: ROUTE });

    expect(await screen.findByRole('heading', { level: 1, name: 'This form isn’t open' })).toBeInTheDocument();
  });

  test('keeps the honeypot out of sight and out of the tab order', async () => {
    serveForm({ questions: [] });
    const { container } = renderWithApp({ route: ROUTE });

    await screen.findByLabelText('First name');
    const trap = container.querySelector('input[name="website"]');
    expect(trap).toHaveAttribute('tabindex', '-1');
    expect(trap).toHaveAttribute('autocomplete', 'off');
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe('FirstTimerThanksPage', () => {
  test('thanks the person without their name when opened directly, and offers the form again', async () => {
    serveForm();
    renderWithApp({ route: '/first-timer/thanks' });

    expect(await screen.findByText('Thank you. Someone from the church will be in touch soon.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fill it in for someone else' })).toHaveAttribute('href', '/first-timer');
  });

  test('invites them to follow the church online, each link opening in a new tab (2C item 10)', async () => {
    serveForm({
      church: {
        ...CHURCH,
        links: [
          { network: 'website', label: 'Website', url: 'https://gcccojodu.org' },
          { network: 'instagram', label: 'Instagram', url: 'https://instagram.com/gcccojodu' },
        ],
      },
    });
    renderWithApp({ route: '/first-timer/thanks' });

    const connected = await screen.findByRole('region', { name: 'Stay connected' });
    const instagram = within(connected).getByRole('link', { name: /Instagram/ });
    expect(instagram).toHaveAttribute('href', 'https://instagram.com/gcccojodu');
    expect(instagram).toHaveAttribute('target', '_blank');
    expect(instagram).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(connected).getByRole('link', { name: /Website/ })).toHaveAttribute('href', 'https://gcccojodu.org');
  });

  test('shows no links when the church has none', async () => {
    serveForm();
    renderWithApp({ route: '/first-timer/thanks' });

    await screen.findByText('Thank you. Someone from the church will be in touch soon.');
    expect(screen.queryByRole('region', { name: 'Stay connected' })).toBeNull();
  });
});

describe('FirstTimerFormPage with a church logo', () => {
  test('while the form loads, a block holds the logo’s place in the card, so the questions don’t move down (owner, 2026-12-30)', async () => {
    let answer;
    server.use(
      http.get(`${API}/public/first-timer-form`, async () => {
        await new Promise((resolve) => {
          answer = resolve;
        });
        return HttpResponse.json({ data: { church: CHURCH, questions: [] } });
      }),
    );
    renderWithApp({ route: ROUTE });

    const card = (await screen.findByRole('heading', { level: 1, name: 'Welcome' })).closest('[data-width]');
    expect(card.querySelector('[data-logo-skeleton]')).not.toBeNull();
    await waitFor(() => expect(answer).toBeDefined());
    answer();
    // A church with no logo has none in the card.
    await screen.findByRole('heading', { level: 1, name: 'Welcome to GCCC Ojodu' });
    expect(card.querySelector('[data-logo-skeleton], img')).toBeNull();
  });

  test('shows the church’s logo above the form', async () => {
    serveForm({ church: { ...CHURCH, logo_url: 'https://res.cloudinary.com/demo/logo.png' }, questions: [] });
    renderWithApp({ route: ROUTE });

    expect(await screen.findByRole('img', { name: 'GCCC Ojodu logo' })).toHaveAttribute('src', 'https://res.cloudinary.com/demo/logo.png');
  });
});

describe('FirstTimerFormPage on a signed-in device', () => {
  test('warns that anyone using the device can open the account, and offers to sign out', async () => {
    serveForm({ questions: [] });
    let signedOut = false;
    server.use(
      http.post(`${API}/auth/sign-out`, () => {
        signedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderWithApp({ route: ROUTE, session: aSession(), me: aFollowUpLeader() });

    expect(
      await screen.findByText('You’re signed in on this device. Anyone using it can open your account. Sign out before you hand it to someone.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(signedOut).toBe(true));
    await waitFor(() => expect(screen.queryByText(/You’re signed in on this device/)).toBeNull());
    expect(screen.getByLabelText('First name')).toBeInTheDocument();
  });

  test('says nothing when nobody is signed in', async () => {
    serveForm({ questions: [] });
    renderWithApp({ route: ROUTE });

    await screen.findByLabelText('First name');
    expect(screen.queryByText(/You’re signed in on this device/)).toBeNull();
  });
});

describe('the phone and WhatsApp, the way people write them (phase O)', () => {
  test('the phone takes a local number with an example to follow, tidies it, and sends it in international form', async () => {
    serveForm({ questions: [q('gender', 'about')] });
    const seen = answerSend();
    const { user } = renderWithApp({ route: ROUTE });

    await user.type(await screen.findByLabelText('First name'), 'Ada');
    const phone = screen.getByRole('textbox', { name: 'Phone' });
    expect(phone).toHaveAccessibleDescription(expect.stringContaining('For example, 0802 123 4567.'));
    await user.type(phone, '08031234567');
    await user.tab();
    expect(phone).toHaveValue('0803 123 4567');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body.phone).toBe('+2348031234567');
    expect(seen.body).not.toHaveProperty('whatsapp');
  });

  test('WhatsApp is the phone unless they untick it; then the number is asked for and sent', async () => {
    serveForm({ questions: [q('gender', 'about')] });
    const seen = answerSend();
    const { user } = renderWithApp({ route: ROUTE });

    await user.type(await screen.findByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Phone'), '0803 123 4567');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    const same = screen.getByRole('checkbox', { name: 'This is my WhatsApp number too' });
    expect(same).toBeChecked();
    expect(screen.queryByRole('textbox', { name: 'WhatsApp number' })).not.toBeInTheDocument();

    await user.click(same);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Enter your WhatsApp number, or tick that it’s your phone number.')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'WhatsApp number' }), '0812 345 6789');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body).toMatchObject({ phone: '+2348031234567', whatsapp: '+2348123456789' });
  });
});

describe('the email, always asked (2E, ADR 0023)', () => {
  test('asks for it in About you, says a welcome email follows, and needs it', async () => {
    serveForm({ questions: [q('gender', 'about')] });
    const { user } = renderWithApp({ route: ROUTE });

    await stepHeading('About you');
    const email = screen.getByLabelText('Email');
    expect(email).toHaveAccessibleDescription(expect.stringContaining('We’ll send your welcome here.'));
    await user.type(email, 'not an email');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('Enter an email address like name@example.com.')).toBeInTheDocument();
  });

  test('asks for an email with no way to skip it (phase R)', async () => {
    serveForm({ questions: [q('gender', 'about')] });
    const seen = answerSend();
    const { user } = renderWithApp({ route: ROUTE });

    await user.type(await screen.findByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Phone'), '0803 123 4567');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    expect(screen.queryByRole('checkbox', { name: /have an email/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(seen.body).toBeNull();
  });

  test('sends a made-up email as it is (phase R)', async () => {
    serveForm({ questions: [q('gender', 'about')] });
    const seen = answerSend();
    const { user } = renderWithApp({ route: ROUTE });

    await user.type(await screen.findByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Phone'), '0803 123 4567');
    await user.type(screen.getByLabelText('Email'), 'none@none.com');
    await user.click(screen.getByRole('radio', { name: 'Female' }));
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    expect(seen.body).toMatchObject({ first_name: 'Ada', email: 'none@none.com' });
    expect(seen.body).not.toHaveProperty('no_email');
  });
});
