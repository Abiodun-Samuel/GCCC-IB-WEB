import { apiRequest } from './client';

/**
 * Every item of a paginated list, for pickers that need the whole list
 * (units, active accounts). Asks 100 at a time and stops at
 * `maxPages`, a guard in case the page count is ever wrong.
 * @param {string} name an endpoint name from endpoints.js
 * @param {{ params?: Record<string, string>, query?: Record<string, unknown>, signal?: AbortSignal, maxPages?: number }} [options]
 *   `params` fills the endpoint's path, e.g. `{ unit }`.
 * @returns {Promise<object[]>}
 */
export async function fetchAllPages(name, { params, query = {}, signal, maxPages = 10 } = {}) {
  const items = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const body = await apiRequest(name, { params, query: { ...query, page, per_page: 100 }, signal });
    items.push(...body.data);
    if (page >= body.meta.last_page) break;
  }
  return items;
}
