import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aFirstTimerFormSettings, aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { saveFile } from '@/lib/files/saveFile';

// The first-timer form where first timers are worked with (phase Q; owner, 2026-12-16, item 8).
vi.mock('@/lib/files/saveFile', () => ({ saveFile: vi.fn() }));

const FIRST = { timeout: 10_000 };
const URL = 'http://localhost:5173/first-timer';

const openCard = async (who = 'worker') => {
  server.use(
    http.post(`${API}/people/search`, () => HttpResponse.json({ data: [], meta: { current_page: 1, last_page: 1, total: 0, per_page: 20, counts: { all: 0, mine: 0 } } })),
    http.get(`${API}/people/assignees`, () => HttpResponse.json({ data: [], meta: {} })),
  );
  const app = renderWithApp({ route: '/dashboard/first-timers', session: aSession(), me: aMe(who, { church: { name: 'GCCC Ibadan' } }) });
  const card = await screen.findByRole('region', { name: 'First-timer form' }, FIRST);
  return { ...app, card };
};

describe('FirstTimerFormCard', () => {
  afterEach(() => vi.restoreAllMocks());

  test('shows the code and the link, copies it and opens the form in a new tab', async () => {
    const { user, card } = await openCard();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    await user.click(await within(card).findByRole('button', { name: 'Copy link' }));
    expect(writeText).toHaveBeenCalledWith(URL);
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Open form (opens in a new tab)' })).toHaveAttribute('href', URL);
  });

  test('says so when the browser can’t copy', async () => {
    const { user, card } = await openCard();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'));
    await user.click(await within(card).findByRole('button', { name: 'Copy link' }));
    expect(await screen.findByText('Couldn’t copy the link. Select it and copy it yourself.')).toBeInTheDocument();
  });

  test('enlarges the code for a visitor to scan, from the code itself or the button', async () => {
    const { user, card } = await openCard();
    await user.click(await within(card).findByRole('button', { name: 'Enlarge code' }));

    const dialog = await screen.findByRole('dialog', { name: 'First-timer form' });
    expect(within(dialog).getByRole('img', { name: 'QR code for GCCC Ibadan’s first-timer form' })).toBeInTheDocument();
    expect(within(dialog).getByText('localhost:5173/first-timer')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(within(card).getByRole('button', { name: 'Show the code larger' }));
    expect(await screen.findByRole('dialog', { name: 'First-timer form' })).toBeInTheDocument();
  });

  test('downloads the code for print', async () => {
    const { user, card } = await openCard();
    await user.click(await within(card).findByRole('button', { name: 'Download code' }));
    await user.click(await screen.findByRole('menuitem', { name: 'SVG, for print' }));
    expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), 'first-timer-qr.svg');
    await user.click(within(card).getByRole('button', { name: 'Download code' }));
    expect(await screen.findByRole('menuitem', { name: 'PNG, for screens' })).toBeInTheDocument();
  });

  test('its title has its round icon, loaded, loading and failed', async () => {
    const titleIcons = (card) => {
      expect(within(card).getByRole('heading', { level: 2, name: 'First-timer form' })).toBeInTheDocument();
      return card.querySelectorAll('.bg-primary-100');
    };
    const loaded = await openCard();
    await within(loaded.card).findByRole('button', { name: 'Copy link' }, FIRST);
    expect(titleIcons(loaded.card)).toHaveLength(1);
    loaded.unmount();

    server.use(http.get(`${API}/church/first-timer-form`, () => new Promise(() => {})));
    const loading = await openCard();
    expect(loading.card).toHaveAttribute('aria-busy', 'true');
    expect(titleIcons(loading.card)).toHaveLength(1);
    loading.unmount();

    server.use(http.get(`${API}/church/first-timer-form`, () => HttpResponse.json({ message: 'Server error.' }, { status: 500 })));
    const failed = await openCard();
    await within(failed.card).findByRole('button', { name: 'Try again' }, FIRST);
    expect(titleIcons(screen.getByRole('region', { name: 'First-timer form' }))).toHaveLength(1);
  });

  test('holds its place while it loads, and offers to try again', async () => {
    let fail = true;
    server.use(
      http.get(`${API}/church/first-timer-form`, () =>
        fail ? HttpResponse.json({ message: 'Server error.' }, { status: 500 }) : HttpResponse.json({ data: aFirstTimerFormSettings() }),
      ),
    );
    const { user, card } = await openCard();
    await user.click(await within(card).findByRole('button', { name: 'Try again' }, FIRST));
    fail = false;
    await user.click(await within(card).findByRole('button', { name: 'Try again' }, FIRST));
    expect(await within(card).findByRole('button', { name: 'Copy link' }, FIRST)).toBeInTheDocument();
  });
});
