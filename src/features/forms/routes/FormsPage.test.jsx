import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The church's three forms (owner, 2026-12-11, item 7), in the homepage's frame.
const FIRST = { timeout: 10_000 };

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

const fillIn = async (user, { message = 'Please pray for my exams.' } = {}) => {
  await user.type(screen.getByLabelText('First name'), 'Ada');
  await user.type(screen.getByLabelText('Last name'), 'Okafor');
  await user.type(screen.getByLabelText('Phone'), '0803 123 4567');
  await user.type(screen.getByRole('textbox', { name: /prayer request|question|testimony/i }), message);
};

describe('FormsPage', () => {
  test('?tab= chooses the form, and choosing another tab changes it', async () => {
    const { user, router } = renderWithApp({ route: '/forms?tab=prayer' });

    const tabs = await screen.findByRole('tablist', { name: 'Forms' }, FIRST);
    expect(within(tabs).getByRole('tab', { name: 'Prayer request' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { level: 1, name: 'Reach out to us' })).toBeInTheDocument();

    await user.click(within(tabs).getByRole('tab', { name: 'Testimony' }));
    expect(router.state.location.search).toBe('?tab=testimony');
    expect(screen.getByRole('heading', { level: 2, name: 'What has God done?' })).toBeInTheDocument();
  });

  test('says how the details are used, in a new tab so nothing typed is lost (phase P)', async () => {
    renderWithApp({ route: '/forms?tab=prayer' });

    const link = await screen.findByRole('link', { name: 'How we use your details (opens in a new tab)' }, FIRST);
    expect(link).toHaveAttribute('href', '/privacy');
    expect(link).toHaveAttribute('target', '_blank');
  });

  test('an unknown tab opens the question form', async () => {
    renderWithApp({ route: '/forms?tab=complaint' });

    const tabs = await screen.findByRole('tablist', { name: 'Forms' }, FIRST);
    expect(within(tabs).getByRole('tab', { name: 'Question' })).toHaveAttribute('aria-selected', 'true');
  });

  test('sends a prayer request with the names, phone and message, then thanks them', async () => {
    const sent = acceptSends();
    const { user } = renderWithApp({ route: '/forms?tab=prayer' });
    await screen.findByRole('tablist', { name: 'Forms' }, FIRST);

    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Send prayer request' }));

    expect(await screen.findByText('Thank you, Ada. Your prayer request has reached the church.')).toBeInTheDocument();
    expect(sent).toEqual([
      { kind: 'prayer', first_name: 'Ada', last_name: 'Okafor', phone: '0803 123 4567', message: 'Please pray for my exams.', website: '' },
    ]);

    await user.click(screen.getByRole('button', { name: 'Send another' }));
    expect(screen.getByLabelText('First name')).toHaveValue('');
  });

  test('every field is needed', async () => {
    const sent = acceptSends();
    const { user } = renderWithApp({ route: '/forms?tab=question' });
    await screen.findByRole('tablist', { name: 'Forms' }, FIRST);

    await user.click(screen.getByRole('button', { name: 'Send question' }));

    expect(await screen.findByText('Enter your first name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your phone number.')).toBeInTheDocument();
    expect(screen.getByText('Write your question.')).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  test('a testimony asks whether they’d share it in church, and sends the answer', async () => {
    const sent = acceptSends();
    const { user } = renderWithApp({ route: '/forms?tab=testimony' });
    await screen.findByRole('tablist', { name: 'Forms' }, FIRST);
    await fillIn(user, { message: 'God healed my mother.' });

    await user.click(screen.getByRole('button', { name: 'Send testimony' }));
    expect(await screen.findByText('Choose yes or no.')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Yes, I’d love to' }));
    await user.click(screen.getByRole('button', { name: 'Send testimony' }));

    await screen.findByText('Thank you, Ada. Your testimony has reached the church.');
    expect(sent[0]).toMatchObject({ kind: 'testimony', wants_to_share: true });
  });

  test('the server’s word on a field shows on that field', async () => {
    server.use(
      http.post(`${API}/public/form-responses`, () =>
        HttpResponse.json({ message: 'Invalid.', errors: { phone: ['Enter a valid phone number.'] } }, { status: 422 }),
      ),
    );
    const { user } = renderWithApp({ route: '/forms?tab=prayer' });
    await screen.findByRole('tablist', { name: 'Forms' }, FIRST);
    await fillIn(user);

    await user.click(screen.getByRole('button', { name: 'Send prayer request' }));

    expect(await screen.findByText('Enter a valid phone number.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Phone')).toHaveAttribute('aria-invalid', 'true'));
  });

  test('signed in, their names and phone are filled in for them', async () => {
    renderWithApp({ route: '/forms?tab=question', session: aSession(), me: aMe('worker') });
    await screen.findByRole('tablist', { name: 'Forms' }, FIRST);

    await waitFor(() => expect(screen.getByLabelText('First name')).toHaveValue('Ada'));
    expect(screen.getByLabelText('Last name')).toHaveValue('Obi');
    expect(screen.getByLabelText('Phone')).toHaveValue('0803 123 4567');
  });

  test('what they’ve typed stays when they choose another form', async () => {
    const { user } = renderWithApp({ route: '/forms' });
    const tabs = await screen.findByRole('tablist', { name: 'Forms' }, FIRST);
    await user.type(screen.getByLabelText('First name'), 'Ada');
    await user.type(screen.getByRole('textbox', { name: 'What would you like to ask?' }), 'Please pray for my exams.');

    await user.click(within(tabs).getByRole('tab', { name: 'Prayer request' }));

    expect(screen.getByLabelText('First name')).toHaveValue('Ada');
    expect(screen.getByRole('textbox', { name: 'What is your prayer request?' })).toHaveValue('Please pray for my exams.');
  });

  test('a testimony sent without its share choice takes the focus to that choice', async () => {
    const { user } = renderWithApp({ route: '/forms?tab=testimony' });
    await screen.findByRole('tablist', { name: 'Forms' }, FIRST);
    await fillIn(user, { message: 'God healed my mother.' });

    await user.click(screen.getByRole('button', { name: 'Send testimony' }));

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Yes, I’d love to' })).toHaveFocus());
  });

  test('its tabs share the width, so all three show on a small phone', async () => {
    renderWithApp({ route: '/forms' });

    expect(await screen.findByRole('tablist', { name: 'Forms' }, FIRST)).toHaveClass('grid', 'w-full');
  });

  test('signed in, "Send another" keeps their names and phone filled in', async () => {
    acceptSends();
    const { user } = renderWithApp({ route: '/forms?tab=question', session: aSession(), me: aMe('worker') });
    await screen.findByRole('tablist', { name: 'Forms' }, FIRST);
    await waitFor(() => expect(screen.getByLabelText('First name')).toHaveValue('Ada'));
    await user.type(screen.getByRole('textbox', { name: 'What would you like to ask?' }), 'What is grace?');
    await user.click(screen.getByRole('button', { name: 'Send question' }));

    await user.click(await screen.findByRole('button', { name: 'Send another' }));

    expect(screen.getByLabelText('First name')).toHaveValue('Ada');
    expect(screen.getByLabelText('Phone')).toHaveValue('0803 123 4567');
    expect(screen.getByRole('textbox', { name: 'What would you like to ask?' })).toHaveValue('');
  });

  test('the brand panel can stay beside the form as it scrolls: the frame clips instead of scrolling', async () => {
    renderWithApp({ route: '/forms' });
    const panel = await screen.findByRole('complementary', { name: 'About these forms' }, FIRST);

    expect(panel).toHaveClass('lg:sticky');
    // Its own clipping (for its glows) is fine; no box around it may scroll.
    expect(panel.parentElement.closest('.overflow-hidden')).toBeNull();
  });
});
