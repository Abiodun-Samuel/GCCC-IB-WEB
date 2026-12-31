import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aCopyCount, aMe, aMessageTemplate, aNewsletter, aNewsletterDraft, aNewsletterOverview, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Writing a newsletter, sending it, and how it went (ADR 0067).
const UNITS = [
  { id: 'U1', name: 'Choir', kind: null, members_count: 12 },
  { id: 'U2', name: 'Media', kind: null, members_count: 5 },
];
const EVERYONE_THERE = { total: 120, will_get: 120, left_out: {} };
const TEMPLATE = aMessageTemplate({ id: 'T1', name: 'Monthly', subject: 'Our month', body_html: '<p>Dear {first_name}, welcome.</p>' });

/** What the API answers for who a saved newsletter goes to: each unit by name. */
const audienceOf = ({ groups, unit_ids: ids }) => ({ groups, units: ids.map((id) => ({ id, name: UNITS.find((unit) => unit.id === id)?.name ?? null })) });

/**
 * Keeps each request as [method path, body]; `newsletter` is what GET answers, changed by each save and send.
 * `count` answers how many the chosen groups come to, told which they are.
 */
function serve({ newsletter = aNewsletterDraft({ id: 'N2' }), overview = aNewsletterOverview(), count = () => EVERYONE_THERE, onSave, onSend, onTest } = {}) {
  const seen = { calls: [], counted: [] };
  let current = newsletter;
  const note = async (request, name) => seen.calls.push([name, request.headers.get('content-type') ? await request.json() : null]);
  const answer = (status = 200) => HttpResponse.json({ data: current }, { status });
  server.use(
    http.get(`${API}/newsletters/overview`, () => HttpResponse.json({ data: overview })),
    http.get(`${API}/newsletters/audience`, async ({ request }) => {
      const chosen = [...new URL(request.url).searchParams.values()];
      seen.counted.push(chosen);
      const answered = await count(chosen);
      return answered instanceof Response ? answered : HttpResponse.json({ data: answered });
    }),
    http.get(`${API}/units`, () => HttpResponse.json(paginated(UNITS))),
    http.get(`${API}/newsletters/:id`, () => answer()),
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([TEMPLATE]))),
    http.post(`${API}/newsletters`, async ({ request }) => {
      await note(request, 'create');
      const body = seen.calls.at(-1)[1];
      current = aNewsletterDraft({ id: 'N2', ...body, audience: audienceOf(body.audience) });
      return answer(201);
    }),
    http.put(`${API}/newsletters/:id`, async ({ request, params }) => {
      await note(request, `save ${params.id}`);
      if (onSave) return onSave();
      const body = seen.calls.at(-1)[1];
      current = { ...current, ...body, audience: audienceOf(body.audience) };
      return answer();
    }),
    http.post(`${API}/newsletters/:id/:action`, async ({ request, params }) => {
      await note(request, `${params.action} ${params.id}`);
      if (params.action === 'test') return onTest?.() ?? HttpResponse.json({ data: { sent_to: 'ada@example.com' } });
      if (params.action === 'send' && onSend) return onSend();
      if (params.action === 'send') {
        const { send_at: sendAt } = seen.calls.at(-1)[1];
        current = sendAt
          ? { ...current, status: 'scheduled', send_at: '2027-01-09T08:00:00Z' }
          : { ...current, status: 'sending', started_at: '2026-12-30T09:00:00Z', counts: aCopyCount({ total: 120, sent: 20, waiting: 100 }) };
      }
      if (params.action === 'cancel') current = { ...current, status: 'cancelled' };
      if (params.action === 'retry') current = { ...current, status: 'sending', counts: { ...current.counts, failed: 0, waiting: current.counts.failed } };
      return answer();
    }),
  );
  return seen;
}

const open = (route = '/dashboard/newsletter/N2', role = 'admin') => renderWithApp({ route, session: aSession(), me: aMe(role) });
const subject = () => screen.findByRole('textbox', { name: /Subject/ });
const write = async (user, words) => {
  await user.click(screen.getByRole('textbox', { name: 'Newsletter' }));
  await user.keyboard(words);
};

describe('writing a newsletter', () => {
  test('while a draft loads, its place is kept: the form, who it goes to, when, and the preview', async () => {
    serve();
    server.use(http.get(`${API}/newsletters/:id`, () => new Promise(() => {})));
    open();
    await waitFor(() => expect(document.querySelector('[data-email-form-skeleton]')).toBeInTheDocument());
    // Five groups, as many as there are boxes once it's loaded.
    expect(document.querySelectorAll('[data-send-to-skeleton] [data-skeleton-choice]')).toHaveLength(5);
  });

  test('a new one is saved as a draft with only a subject, and opens at its own address', async () => {
    const seen = serve();
    const { user, router } = open('/dashboard/newsletter/new');
    await user.type(await subject(), 'January news');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/newsletter/N2'));
    expect(seen.calls).toEqual([['create', { subject: 'January news', body_html: '<p></p>', audience: { groups: ['subscribers'], unit_ids: [] } }]]);
    expect(await screen.findByText('Draft saved')).toBeInTheDocument();
  });

  test('a draft needs its subject', async () => {
    const seen = serve();
    const { user } = open('/dashboard/newsletter/new');
    await subject();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Write a subject.')).toBeInTheDocument();
    expect(seen.calls).toEqual([]);
  });

  test('starts from a template, and previews it as the writer would get it, the church its sender', async () => {
    serve();
    const { user } = open('/dashboard/newsletter/new');
    await user.click(await screen.findByRole('button', { name: /Start from a template/ }));
    await user.click(await screen.findByRole('option', { name: 'Monthly' }));

    expect(await subject()).toHaveValue('Our month');
    const me = aMe('admin').account;
    expect(await screen.findByText(`Dear ${me.first_name ?? me.name.split(' ')[0]}, welcome.`)).toBeInTheDocument();
  });

  test('a template that says how to sign in shows it, and who gets it without', async () => {
    serve();
    server.use(
      http.get(`${API}/message-templates`, () =>
        HttpResponse.json(paginated([aMessageTemplate({ id: 'T2', name: 'Sign in', subject: 'Our app', body_html: '<p>We have an app.</p><p>{sign_in_details}</p>' })])),
      ),
    );
    const { user } = open('/dashboard/newsletter/new');
    await user.click(await screen.findByRole('button', { name: /Start from a template/ }));
    await user.click(await screen.findByRole('option', { name: 'Sign in' }));

    const preview = screen.getByRole('region', { name: /Preview for/ });
    expect(await within(preview).findByText(/You can sign in at/)).toBeInTheDocument();
    expect(within(preview).getByText('People with no sign-in get it without the sign-in paragraph.')).toBeInTheDocument();
  });

  test('sends the writer a test of what’s on the screen', async () => {
    const seen = serve();
    const { user } = open();
    const field = await subject();
    await user.clear(field);
    await user.type(field, 'New words');
    await user.click(screen.getByRole('button', { name: 'Send me a test' }));

    expect(await screen.findByText('A test is on its way to ada@example.com.')).toBeInTheDocument();
    expect(seen.calls.map(([name]) => name)).toEqual(['save N2', 'test N2']);
    expect(seen.calls[0][1].subject).toBe('New words');
  });

  test('a test the mailbox refuses says why, and a new draft isn’t made twice', async () => {
    const seen = serve({ onTest: () => HttpResponse.json({ message: 'The test email couldn’t be sent: wrong password.', code: 'server_error' }, { status: 502 }) });
    const { user } = open('/dashboard/newsletter/new');
    await user.type(await subject(), 'News');
    await user.click(screen.getByRole('button', { name: 'Send me a test' }));
    expect(await screen.findByText('The test email couldn’t be sent: wrong password.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(seen.calls.map(([name]) => name)).toEqual(['create', 'test N2', 'save N2']));
  });

  test('goes to subscribers once the number is confirmed, and shows how it’s going', async () => {
    const seen = serve({ overview: aNewsletterOverview({ mailbox: { left_today: 100 } }) });
    const { user } = open();
    await subject();
    await user.click(screen.getByRole('button', { name: 'Send now' }));

    const check = await screen.findByRole('alertdialog', { name: 'Send this to 120 people?' });
    expect(within(check).getByText(/goes now to Subscribers, one email each/)).toBeInTheDocument();
    expect(within(check).getByText(/About 100 can go today/)).toBeInTheDocument();
    expect(seen.calls).toEqual([]);
    await user.click(within(check).getByRole('button', { name: 'Send to 120 people' }));

    expect(await screen.findByRole('region', { name: 'How it’s going' })).toHaveTextContent('20 of 120 have gone');
    expect(seen.calls.map(([name]) => name)).toEqual(['save N2', 'send N2']);
    expect(seen.calls[1][1]).toEqual({ send_at: null });
  });

  test('can be scheduled for a day and a time', async () => {
    const seen = serve();
    const { user } = open();
    await subject();
    await user.click(screen.getByRole('radio', { name: 'Later' }));
    await user.click(await screen.findByRole('button', { name: 'Schedule' }));
    const check = await screen.findByRole('alertdialog');
    expect(check).toHaveTextContent('to whoever is in Subscribers then (120 now)');
    await user.click(within(check).getByRole('button', { name: 'Schedule' }));

    expect(await screen.findByRole('region', { name: 'How it’s going' })).toHaveTextContent('Goes on');
    expect(seen.calls[1]).toEqual(['send N2', { send_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2} 09:00$/) }]);
  });

  test('an empty one isn’t sent', async () => {
    const seen = serve({ newsletter: aNewsletterDraft({ id: 'N2', body_html: '' }) });
    const { user } = open();
    await subject();
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Write the message.')).toBeInTheDocument();
    expect(seen.calls).toEqual([]);

    await write(user, 'Hello.');
    expect(await screen.findByRole('button', { name: 'Send now' })).toBeEnabled();
  });

  test('with no mailbox, it can be written but not sent or tested', async () => {
    serve({ overview: aNewsletterOverview({ mailbox: { ready: false, address: null } }) });
    open();
    expect(await screen.findByRole('region', { name: 'Newsletters can’t go out yet' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Send now' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send me a test' })).toBeDisabled();
  });

  test('a refused time goes on its field, and the draft is kept', async () => {
    serve({
      onSend: () => HttpResponse.json({ message: 'Invalid.', code: 'validation_failed', errors: { send_at: ['Choose a time at least five minutes from now.'] } }, { status: 422 }),
    });
    const { user } = open();
    await subject();
    await user.click(screen.getByRole('radio', { name: 'Later' }));
    await user.click(await screen.findByRole('button', { name: 'Schedule' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Schedule' }));
    expect(await screen.findByText('Choose a time at least five minutes from now.')).toBeInTheDocument();
  });
});

describe('who a newsletter goes to (ADR 0069)', () => {
  const box = (name) => screen.findByRole('checkbox', { name });
  const pickUnit = async (user, name) => {
    await user.click(screen.getByRole('button', { name: /Units/ }));
    await user.click(await screen.findByRole('option', { name }));
    await user.keyboard('{Escape}');
  };

  test('a new one starts with subscribers alone, and says how many will get it', async () => {
    const seen = serve();
    open('/dashboard/newsletter/new');
    expect(await box('Subscribers')).toBeChecked();
    for (const name of ['Members', 'Glory Team (workers)', 'Leaders', 'First timers']) expect(await box(name)).not.toBeChecked();
    expect(await screen.findByText('120 people will get it.')).toBeInTheDocument();
    expect(seen.counted).toEqual([['subscribers']]);
  });

  test('goes to the groups and units chosen, with who won’t get it and why, and names them before it goes', async () => {
    const seen = serve({ count: (chosen) => (chosen.includes('U1') ? { total: 60, will_get: 57, left_out: { left_newsletter: 2, no_email: 1 } } : EVERYONE_THERE) });
    const { user } = open();
    await user.click(await box('Subscribers'));
    await user.click(await box('Leaders'));
    await pickUnit(user, 'Choir');
    expect(await screen.findByText('57 people will get it.')).toBeInTheDocument();
    expect(screen.getByText('3 won’t: left the newsletter (2), no email address (1).')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send now' }));
    const check = await screen.findByRole('alertdialog', { name: 'Send this to 57 people?' });
    expect(check).toHaveTextContent('goes now to Leaders and Choir, one email each');
    await user.click(within(check).getByRole('button', { name: 'Send to 57 people' }));
    await waitFor(() => expect(seen.calls.map(([name]) => name)).toEqual(['save N2', 'send N2']));
    expect(seen.calls[0][1].audience).toEqual({ groups: ['leaders'], unit_ids: ['U1'] });
    expect(await screen.findByText('To Leaders and Choir. Written by Ada Obi.')).toBeInTheDocument();
  });

  test('they’re counted again when Send is pressed, so the number confirmed is today’s', async () => {
    let people = 120;
    serve({ count: () => ({ total: people, will_get: people, left_out: {} }) });
    const { user } = open();
    await screen.findByText('120 people will get it.');
    people = 118;
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByRole('alertdialog', { name: 'Send this to 118 people?' })).toBeInTheDocument();
  });

  test('when they can’t be counted again it says why, and nothing goes', async () => {
    let down = false;
    const seen = serve({ count: () => (down ? HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 }) : EVERYONE_THERE) });
    const { user } = open();
    await screen.findByText('120 people will get it.');
    down = true;
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send now' })).toBeEnabled());
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(seen.calls).toEqual([]);
  });

  test('what goes is what they confirmed, even if a box was ticked while it was counted', async () => {
    let answerNow;
    let asked = 0;
    const seen = serve({ count: () => ((asked += 1) === 2 ? new Promise((resolve) => (answerNow = () => resolve(EVERYONE_THERE))) : EVERYONE_THERE) });
    const { user } = open();
    await screen.findByText('120 people will get it.');
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    await waitFor(() => expect(answerNow).toBeDefined());
    await user.click(await box('Members'));
    answerNow();

    const check = await screen.findByRole('alertdialog', { name: 'Send this to 120 people?' });
    expect(check).toHaveTextContent('goes now to Subscribers, one email each');
    await user.click(within(check).getByRole('button', { name: 'Send to 120 people' }));
    await waitFor(() => expect(seen.calls.map(([name]) => name)).toEqual(['save N2', 'send N2']));
    expect(seen.calls[0][1].audience).toEqual({ groups: ['subscribers'], unit_ids: [] });
  });

  test('with nothing chosen it can be saved but not sent', async () => {
    const seen = serve();
    const { user } = open();
    await user.click(await box('Subscribers'));
    expect(screen.queryByText(/will get it/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Choose who it goes to.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Subscribers' })).toHaveFocus());

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(seen.calls).toHaveLength(1));
    expect(seen.calls[0][1].audience).toEqual({ groups: [], unit_ids: [] });
  });

  test('with nobody there to get it, it says so instead of asking', async () => {
    serve({ count: () => ({ total: 2, will_get: 0, left_out: { no_email: 2 } }) });
    const { user } = open();
    expect(await screen.findByText('Nobody you chose can get it.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    expect(await screen.findByText('Nobody there can get it, so there’s no one to send this to.')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  test('warns that first timers are the likeliest to call it spam', async () => {
    serve();
    const { user } = open();
    const spam = /First timers didn’t ask for a newsletter/;
    await box('First timers');
    expect(screen.queryByText(spam)).not.toBeInTheDocument();
    await user.click(await box('First timers'));
    expect(screen.getByText(spam)).toBeInTheDocument();
  });

  test('a draft keeps who it’s for; a unit deleted since is taken off it, and said so', async () => {
    const seen = serve({ newsletter: aNewsletterDraft({ id: 'N2', audience: { groups: ['members'], units: [{ id: 'U9', name: null }, { id: 'U2', name: 'Media' }] } }) });
    const { user } = open();
    expect(await box('Members')).toBeChecked();
    expect(await box('Subscribers')).not.toBeChecked();
    expect(await screen.findByText('A unit this was for has been deleted, so it’s been taken off. Check who it goes to.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(seen.calls[0]?.[1].audience).toEqual({ groups: ['members'], unit_ids: ['U2'] }));
  });

  test('what the server says of the choice goes beside it', async () => {
    serve({
      onSave: () => HttpResponse.json({ message: 'Invalid.', code: 'validation_failed', errors: { 'audience.unit_ids': ['One of the units isn’t there any more. Choose again.'] } }, { status: 422 }),
    });
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('One of the units isn’t there any more. Choose again.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Subscribers' })).toBeInvalid();
  });

  test('when they can’t be counted it says so, and counts again when asked', async () => {
    let down = true;
    serve({ count: () => (down ? HttpResponse.json({ message: 'Down.', code: 'server_error' }, { status: 503 }) : EVERYONE_THERE) });
    const { user } = open();
    expect(await screen.findByText('We couldn’t count who will get it.')).toBeInTheDocument();
    down = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('120 people will get it.')).toBeInTheDocument();
  });
});

describe('how a newsletter went', () => {
  test('a sent one shows its numbers and its words, and starts another', async () => {
    serve({ newsletter: aNewsletter({ id: 'N1', counts: aCopyCount({ total: 120, sent: 117, failed: 2, skipped: 1, unsubscribed: 4 }) }) });
    open('/dashboard/newsletter/N1');

    const numbers = within(await screen.findByRole('list', { name: 'How it went' }));
    expect(numbers.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Sent117', 'Waiting0', 'Failed2', 'Not sent1', 'Unsubscribed4', 'Came back–']);
    expect(screen.getByText(/here is our news/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Duplicate' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Stop sending' })).not.toBeInTheDocument();
  });

  test('its failures are tried again, with the mail server’s reason shown', async () => {
    const seen = serve({ newsletter: aNewsletter({ id: 'N1', problem: '550 No such user', counts: aCopyCount({ total: 3, sent: 1, failed: 2 }) }) });
    const { user } = open('/dashboard/newsletter/N1');
    expect(await screen.findByText(/550 No such user/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try the failed ones again' }));
    await waitFor(() => expect(seen.calls.map(([name]) => name)).toEqual(['retry N1']));
    expect(await screen.findByText('Trying 2 again.')).toBeInTheDocument();
  });

  test('says how many came back and why, once that’s being checked (ADR 0069)', async () => {
    serve({
      newsletter: aNewsletter({ id: 'N1', counts: aCopyCount({ total: 120, sent: 120, returned: 5, returned_dead: 2, returned_spam: 1 }) }),
      overview: aNewsletterOverview({ mailbox: { reports: { set_up: true, read_at: '2026-12-30T09:00:00Z', problem: null } } }),
    });
    open('/dashboard/newsletter/N1');
    const numbers = within(await screen.findByRole('list', { name: 'How it went' }));
    await waitFor(() => expect(numbers.getAllByRole('listitem').at(-1)).toHaveTextContent('Came back5'));
    expect(
      screen.getByText('2 went to addresses that don’t work, so newsletters and messages stopped going there. 1 was refused as spam. 2 couldn’t be delivered this time, such as to a full mailbox, and will be tried with the next newsletter.'),
    ).toBeInTheDocument();
  });

  test('one going out can be stopped after asking', async () => {
    const seen = serve({ newsletter: aNewsletter({ id: 'N1', status: 'sending', sent_at: null, counts: aCopyCount({ total: 120, sent: 40, waiting: 80 }) }) });
    const { user } = open('/dashboard/newsletter/N1');
    await user.click(await screen.findByRole('button', { name: 'Stop sending' }));
    const check = await screen.findByRole('alertdialog', { name: 'Stop sending “December news”?' });
    expect(within(check).getByText(/40 have it already/)).toBeInTheDocument();
    await user.click(within(check).getByRole('button', { name: 'Stop sending' }));
    await waitFor(() => expect(seen.calls.map(([name]) => name)).toEqual(['cancel N1']));
    expect(await screen.findByText('Stopped. Whoever hadn’t got it yet won’t.')).toBeInTheDocument();
  });

  test('one that’s gone says it isn’t here', async () => {
    serve();
    server.use(http.get(`${API}/newsletters/:id`, () => HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 })));
    open('/dashboard/newsletter/N7');
    expect(await screen.findByText('This couldn’t load')).toBeInTheDocument();
  });
});
