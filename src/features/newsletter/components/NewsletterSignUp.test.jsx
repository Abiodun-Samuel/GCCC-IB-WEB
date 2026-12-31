import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Signing up for the newsletter (owner, 2026-12-30, ADR 0067), in the website's footer.
const FIRST = { timeout: 10_000 };

/** Everything is on screen, so the form's code loads. */
class OnScreen {
  constructor(callback) {
    this.callback = callback;
  }
  observe(target) {
    this.callback([{ target, isIntersecting: true, intersectionRatio: 1 }], this);
  }
  unobserve() {}
  disconnect() {}
}
beforeEach(() => vi.stubGlobal('IntersectionObserver', OnScreen));
afterEach(() => vi.unstubAllGlobals());

/** Answers each sign-up with `status`, and keeps what was sent. */
const acceptSignUps = (status = 'check_email') => {
  const sent = [];
  server.use(
    http.post(`${API}/public/newsletter/subscriptions`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ data: { status } }, { status: 201 });
    }),
  );
  return sent;
};

const openBand = async (options = {}) => {
  const view = renderWithApp({ route: '/', ...options });
  const band = await screen.findByRole('region', { name: 'Get Our Newsletter' }, FIRST);
  await within(band).findByRole('button', { name: 'Subscribe' }, FIRST);
  return { ...view, band: within(band) };
};

const fillIn = async (user, band) => {
  await user.type(band.getByLabelText('First name'), 'Ada');
  await user.type(band.getByLabelText('Email'), 'ada@example.com');
};

describe('the footer’s newsletter sign-up', () => {
  test('a visitor signs up, and is told to look for the email, whoever they are', async () => {
    const sent = acceptSignUps();
    const { user, band } = await openBand();
    await fillIn(user, band);
    await user.click(band.getByRole('button', { name: 'Subscribe' }));

    const told = await band.findByText('Check your email, Ada');
    expect(told).toHaveFocus();
    // The answer never says whether an address is on the list already.
    expect(
      band.getByText('Unless ada@example.com already gets our newsletter, we’ve sent it a link. Open it within 7 days to finish.', { exact: false }),
    ).toBeInTheDocument();
    expect(sent).toEqual([{ first_name: 'Ada', email: 'ada@example.com', website: '' }]);
  });

  test('someone signed in has their own details filled in, and is subscribed at once', async () => {
    const sent = acceptSignUps('subscribed');
    const me = aMe('worker');
    const { user, band } = await openBand({ session: aSession(), me });

    await waitFor(() => expect(band.getByLabelText('Email')).toHaveValue(me.account.email), FIRST);
    expect(band.getByLabelText('First name')).toHaveValue(me.account.first_name);
    await user.click(band.getByRole('button', { name: 'Subscribe' }));

    expect(await band.findByText(`You’re subscribed, ${me.account.first_name}`)).toBeInTheDocument();
    expect(band.getByText(`Our next newsletter will come to ${me.account.email}.`, { exact: false })).toBeInTheDocument();
    expect(sent).toEqual([{ first_name: me.account.first_name, email: me.account.email, website: '' }]);
  });

  test('asks for both, and sends nothing until they’re right', async () => {
    const sent = acceptSignUps();
    const { user, band } = await openBand();
    await user.click(band.getByRole('button', { name: 'Subscribe' }));

    expect(await band.findByText('Enter your first name.')).toBeInTheDocument();
    expect(band.getByText('Enter your email address.')).toBeInTheDocument();
    expect(band.getByLabelText('First name')).toHaveFocus();
    expect(sent).toEqual([]);
  });

  test('a refusal goes on its field, and anything else above the form', async () => {
    const { user, band } = await openBand();
    server.use(
      http.post(`${API}/public/newsletter/subscriptions`, () =>
        HttpResponse.json({ message: 'Check it.', code: 'validation_failed', errors: { first_name: ['Use letters only.'] } }, { status: 422 }),
      ),
    );
    await fillIn(user, band);
    await user.click(band.getByRole('button', { name: 'Subscribe' }));
    expect(await band.findByText('Use letters only.')).toBeInTheDocument();

    server.use(http.post(`${API}/public/newsletter/subscriptions`, () => HttpResponse.json({ message: 'Too many tries. Wait a minute.', code: 'too_many_requests' }, { status: 429 })));
    await user.click(band.getByRole('button', { name: 'Subscribe' }));
    expect(await band.findByRole('alert')).toHaveTextContent('Too many');
  });

  test('can sign someone else up after', async () => {
    acceptSignUps();
    const { user, band } = await openBand();
    await fillIn(user, band);
    await user.click(band.getByRole('button', { name: 'Subscribe' }));
    await user.click(await band.findByRole('button', { name: 'Use another email' }));

    expect(band.getByLabelText('Email')).toHaveValue('');
  });
});
