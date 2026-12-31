import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { paginated } from '@/test/fixtures';
import { API, server } from '@/test/server';
import { fetchAllPages } from './fetchAllPages';

describe('fetchAllPages', () => {
  test('joins every page, asking 100 at a time with the given query', async () => {
    const queries = [];
    server.use(
      http.get(`${API}/units`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        queries.push(Object.fromEntries(params));
        const page = Number(params.get('page'));
        return HttpResponse.json(paginated([{ id: `U${page}` }], { current_page: page, last_page: 3 }));
      }),
    );

    const units = await fetchAllPages('units', { query: { sort: 'name' } });

    expect(units.map((unit) => unit.id)).toEqual(['U1', 'U2', 'U3']);
    expect(queries[0]).toEqual({ sort: 'name', page: '1', per_page: '100' });
  });

  test('stops at maxPages even if the API says there are more', async () => {
    server.use(
      http.get(`${API}/units`, ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'));
        return HttpResponse.json(paginated([{ id: `U${page}` }], { current_page: page, last_page: 999 }));
      }),
    );

    expect(await fetchAllPages('units', { maxPages: 2 })).toHaveLength(2);
  });
});
