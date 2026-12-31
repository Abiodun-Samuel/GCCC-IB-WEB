import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aSermonCard, paginated } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { SermonsCarouselPanel } from './SermonsCarouselPanel';

// The church's sermons on every Home (phase M, owner 2026-12-11: "youtube video carousel (if sermon is available)").
const FIRST = { timeout: 10_000 };
const TEN = Array.from({ length: 10 }, (_, index) =>
  aSermonCard({ video_id: `sermon${String(index).padStart(5, '0')}`, title: `Sermon ${index + 1}` }),
);
const serve = (sermons = TEN) => server.use(http.get(`${API}/public/sermons`, () => HttpResponse.json(paginated(sermons, { per_page: 12 }))));
const render = () => renderWithApp({ route: '/', routeList: [{ path: '/', element: <SermonsCarouselPanel /> }] });

describe('SermonsCarouselPanel', () => {
  test('shows the newest eight in a row, with the way to all of them', async () => {
    serve();
    render();

    const panel = await screen.findByRole('region', { name: 'Sermons' }, FIRST);
    const row = await within(panel).findByRole('list', { name: 'Newest sermons' });
    expect(within(row).getAllByRole('listitem')).toHaveLength(8);
    // Each opens the sermon's page, where it plays.
    expect(within(row).getByRole('link', { name: 'Sermon 1' })).toHaveAttribute('href', '/sermons/sermon00000');
    expect(within(row).queryByRole('link', { name: 'Sermon 9' })).not.toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'All sermons' })).toHaveAttribute('href', '/sermons');
    expect(within(panel).getByRole('button', { name: 'Earlier in the row' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Later in the row' })).toBeInTheDocument();
  });

  test('the arrow keys move along the row', async () => {
    serve();
    const { user } = render();

    const first = await screen.findByRole('link', { name: 'Sermon 1' }, FIRST);
    first.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Sermon 2' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('link', { name: 'Sermon 8' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{Home}');
    expect(first).toHaveFocus();
  });

  test('while they load, the row keeps its cards’ shape', async () => {
    server.use(http.get(`${API}/public/sermons`, () => new Promise(() => {})));
    render();

    const panel = await screen.findByRole('region', { name: 'Sermons' }, FIRST);
    expect(panel.querySelectorAll('[data-sermon-tile-skeleton]')).toHaveLength(4);
  });

  test('no sermons, or none that load: no panel at all', async () => {
    serve([]);
    const { container, unmount } = render();
    await waitFor(() => expect(container.querySelector('section')).toBeNull(), FIRST);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(screen.queryByRole('region', { name: 'Sermons' })).not.toBeInTheDocument();
    unmount();

    server.use(http.get(`${API}/public/sermons`, () => HttpResponse.json({ message: 'Down' }, { status: 503 })));
    render();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(screen.queryByRole('region', { name: 'Sermons' })).not.toBeInTheDocument();
  });
});
