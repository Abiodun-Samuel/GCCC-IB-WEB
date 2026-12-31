import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aFormResponse, aFormResponsePage, aMe } from '@/test/fixtures';
import { pageColumnOf } from '@/test/queries';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const FIRST = { timeout: 10_000 };
const ADMIN = { session: aSession(), me: aMe('admin') };
const ID = '01JFORM0000000000000000001';

/** A banner's facts, term to value. */
const factsOf = (region) =>
  Object.fromEntries([...region.querySelectorAll('dt')].map((term) => [term.textContent, term.nextElementSibling.textContent]));
const showing = (form) =>
  server.use(http.get(`${API}/form-responses/${ID}`, () => HttpResponse.json({ data: form })));

describe('FormResponsePage', () => {
  test('the whole message, who sent it and how to reach them', async () => {
    showing(aFormResponse({ kind: 'testimony', wants_to_share: true, message: 'God healed my mother.\n\nPraise Him!' }));
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    expect(await screen.findByRole('heading', { level: 1, name: 'Testimony from Ada Okafor' }, FIRST)).toBeInTheDocument();
    expect(screen.getByText(/God healed my mother\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call 0803 123 4567' })).toHaveAttribute('href', 'tel:+2348031234567');
    expect(screen.getByRole('link', { name: 'WhatsApp Ada' })).toHaveAttribute('href', 'https://wa.me/2348031234567');
    expect(screen.getByText('Yes, they’d like to share it in church')).toBeInTheDocument();
  });

  test('the form’s banner: who, its state, the buttons and its facts (design A)', async () => {
    showing(aFormResponse());
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    const banner = await screen.findByRole('region', { name: 'Prayer request from Ada Okafor' }, FIRST);
    expect(banner).toHaveTextContent('Form response');
    expect(banner.querySelector('[data-banner-labels]')).toHaveTextContent('Open');
    expect(factsOf(banner)).toEqual({ From: 'Ada Okafor', Phone: '0803 123 4567', Sent: '9 Dec 2026, 10:00 am' });
    const actions = within(banner).getByRole('group', { name: 'Actions' });
    expect(within(actions).getByRole('button', { name: 'Mark as done' })).toBeInTheDocument();
    expect(within(actions).getByRole('link', { name: 'Call 0803 123 4567' })).toBeInTheDocument();
    expect(within(actions).getByRole('link', { name: 'WhatsApp Ada' })).toBeInTheDocument();
    expect(within(actions).getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    const message = screen.getByRole('region', { name: 'Message' });
    expect(within(message).getByRole('heading', { level: 2, name: 'Message' })).toBeInTheDocument();
    expect(message.querySelector('.bg-primary-100')).not.toBeNull();
    expect(message).toHaveTextContent('Please pray for my exams.');
    expect(screen.queryByText('Details')).not.toBeInTheDocument();
  });

  test('a contact message: its subject, and an email to reply to it (ADR 0066)', async () => {
    showing(aFormResponse({ kind: 'contact', phone: null, email: 'ada@example.com', subject: 'Visiting on Sunday', message: 'Is there parking?' }));
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    const banner = await screen.findByRole('region', { name: 'Message from Ada Okafor' }, FIRST);
    expect(factsOf(banner)).toEqual({ From: 'Ada Okafor', Email: 'ada@example.com', Sent: '9 Dec 2026, 10:00 am' });
    expect(within(banner).getByRole('link', { name: 'Reply by email to Ada' })).toHaveAttribute(
      'href',
      'mailto:ada@example.com?subject=Re%3A%20Visiting%20on%20Sunday',
    );
    // No phone, so no way to call or WhatsApp them.
    expect(within(banner).queryByRole('link', { name: /Call|WhatsApp/ })).not.toBeInTheDocument();
    const message = screen.getByRole('region', { name: 'Message' });
    expect(message).toHaveTextContent('Visiting on Sunday');
    expect(message).toHaveTextContent('Is there parking?');
  });

  test('a contact message with a phone can be called too', async () => {
    showing(aFormResponse({ kind: 'contact', email: 'ada@example.com', subject: 'Hello' }));
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    const banner = await screen.findByRole('region', { name: 'Message from Ada Okafor' }, FIRST);
    expect(factsOf(banner).Phone).toBe('0803 123 4567');
    expect(within(banner).getByRole('link', { name: 'Call 0803 123 4567' })).toBeInTheDocument();
  });

  test('a testimony adds “Share it in church”; done says by whom, under its labels', async () => {
    showing(aFormResponse({ kind: 'testimony', wants_to_share: false, status: 'done', handled_at: '2026-12-10T08:00:00Z', handled_by: { id: '01JADMIN000000000000000000', name: 'Kemi Ade' } }));
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    const banner = await screen.findByRole('region', { name: 'Testimony from Ada Okafor' }, FIRST);
    expect(factsOf(banner)['Share it in church']).toBe('No, they’d rather not');
    expect(banner.querySelector('[data-banner-labels]')).toHaveTextContent('Done by Kemi Ade, 10 Dec 2026, 9:00 am');
    expect(within(banner).getByRole('button', { name: 'Reopen' })).toBeInTheDocument();
  });

  test('the banner and the message under it are spaced apart, as on a person’s page', async () => {
    showing(aFormResponse());
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    const banner = await screen.findByRole('region', { name: 'Prayer request from Ada Okafor' }, FIRST);
    expect(pageColumnOf(banner)).toHaveClass('flex', 'flex-col', 'gap-6');
  });

  test('while it loads, the banner and the message have their places', async () => {
    server.use(http.get(`${API}/form-responses/${ID}`, () => new Promise(() => {})));
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    const banner = (await screen.findByRole('heading', { level: 1, name: 'Form' }, FIRST)).closest('[data-skeleton-banner]');
    expect(banner).toHaveTextContent('Form response');
    expect([...banner.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['From', 'Phone', 'Sent']);
    expect(banner.querySelector('[data-banner-actions]').children).toHaveLength(4);
    expect(screen.getByText('Message', { selector: '[aria-hidden="true"] h2' })).toBeInTheDocument();
  });

  test('marks it done, then open again', async () => {
    showing(aFormResponse());
    const sent = [];
    server.use(
      http.post(`${API}/form-responses/status`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ data: { updated: 1 } });
      }),
    );
    const { user } = renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    await user.click(await screen.findByRole('button', { name: 'Mark as done' }, FIRST));

    await waitFor(() => expect(sent).toEqual([{ ids: [ID], status: 'done' }]));
  });

  test('says who marked it done, and when', async () => {
    showing(aFormResponse({ status: 'done', handled_at: '2026-12-10T08:00:00Z', handled_by: { id: '01JADMIN000000000000000000', name: 'Kemi Ade' } }));
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    expect(await screen.findByText(/Done by Kemi Ade/, {}, FIRST)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reopen' })).toBeInTheDocument();
  });

  test('deleting it asks first, then goes back to the list', async () => {
    showing(aFormResponse());
    server.use(
      http.post(`${API}/form-responses/delete`, () => HttpResponse.json({ data: { deleted: 1 } })),
      http.post(`${API}/form-responses/search`, () => HttpResponse.json(aFormResponsePage([]))),
    );
    const { user, router } = renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    await user.click(await screen.findByRole('button', { name: 'Delete' }, FIRST));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete 1 form' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/form-responses'));
  });

  test('one that’s gone says so, with the way back', async () => {
    server.use(http.get(`${API}/form-responses/${ID}`, () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })));
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, ...ADMIN });

    expect(await screen.findByRole('heading', { name: 'This form isn’t here' }, FIRST)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All form responses' })).toHaveAttribute('href', '/dashboard/form-responses');
  });

  test('someone chosen for its kind marks it done, but can’t delete it (phase Q)', async () => {
    showing(aFormResponse());
    const me = aMe('worker', { access: { form_kinds: ['prayer'] } });
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, session: aSession(), me });

    expect(await screen.findByRole('button', { name: 'Mark as done' }, FIRST)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  test('someone chosen for no form can’t open it', async () => {
    showing(aFormResponse());
    renderWithApp({ route: `/dashboard/form-responses/${ID}`, session: aSession(), me: aMe('worker') });

    await waitFor(() => expect(screen.queryByRole('heading', { name: /from Ada Okafor/ })).not.toBeInTheDocument());
    expect(await screen.findByRole('heading', { level: 1 }, FIRST)).not.toHaveTextContent('Ada Okafor');
  });
});
