import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { VerseOfTheDayPanel } from './VerseOfTheDayPanel';

const FIRST = { timeout: 10_000 };
const render = () => renderWithApp({ route: '/', routeList: [{ path: '/', element: <VerseOfTheDayPanel /> }] });

describe('VerseOfTheDayPanel', () => {
  test('shows the day’s verse, its reference and translation', async () => {
    render();

    const panel = await screen.findByRole('region', { name: 'Verse of the day' }, FIRST);
    expect(await screen.findByText('This is the day which the LORD hath made; we will rejoice and be glad in it.')).toBeInTheDocument();
    expect(panel).toHaveTextContent('Psalm 118:24 (KJV)');
  });

  test('while it loads, the verse’s lines and reference stand in', async () => {
    server.use(http.get(`${API}/public/verse`, () => new Promise(() => {})));
    render();

    await screen.findByRole('region', { name: 'Verse of the day' }, FIRST);
    expect(document.querySelectorAll('[data-verse-skeleton] > *')).toHaveLength(3);
  });

  test('says nothing at all when the verse can’t load', async () => {
    server.use(http.get(`${API}/public/verse`, () => HttpResponse.json({ message: 'Down' }, { status: 503 })));
    const { container } = render();

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});
