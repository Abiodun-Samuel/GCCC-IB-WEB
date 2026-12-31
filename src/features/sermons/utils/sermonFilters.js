/**
 * The library's filters (owner, 2026-12-11: "with search, year and month
 * filters"), kept in the address so a filtered list can be shared and
 * survives a reload: a playlist (or none), words in the title, a day group
 * (phase S), a year and a month of it, or every sermon at once (show=all).
 */
import { SERMON_DAYS } from './sermonDays';

/** No filter: the library's latest row and its playlists' shelves. */
export const NO_FILTERS = Object.freeze({ group: '', search: '', day: '', year: '', month: '', all: false });

const YEAR = /^\d{4}$/;
/** What the API takes: from YouTube's first year; a playlist's ID (a ULID) or none; up to 100 letters. */
const FIRST_YEAR = 2005;
const LAST_YEAR = 2100;
const GROUP = /^(?:none|[0-7][0-9A-HJKMNP-TV-Z]{25})$/i;
const MOST_LETTERS = 100;
const MONTH = /^(?:[1-9]|1[0-2])$/;
/** The order the address and the API take the filters in. */
const KEYS = ['group', 'search', 'day', 'year', 'month'];

/**
 * @param {URLSearchParams} params
 * @returns {{ group: string, search: string, day: string, year: string, month: string, all: boolean }}
 */
export function filtersFrom(params) {
  const asked = params.get('year') ?? '';
  const year = YEAR.test(asked) && Number(asked) >= FIRST_YEAR && Number(asked) <= LAST_YEAR ? asked : '';
  const group = params.get('group') ?? '';
  const month = year && MONTH.test(params.get('month') ?? '') ? params.get('month') : '';
  const day = params.get('day') ?? '';
  return {
    // A link the API would refuse falls back to the library rather than an error.
    group: GROUP.test(group) ? group : '',
    search: (params.get('search') ?? '').trim().slice(0, MOST_LETTERS),
    day: SERMON_DAYS.some((known) => known.value === day) ? day : '',
    year,
    month,
    all: params.get('show') === 'all',
  };
}

/** @param {ReturnType<typeof filtersFrom>} filters */
export const isFiltered = (filters) => Boolean(filters.group || filters.search || filters.day || filters.year || filters.all);

/**
 * What to ask the API for: the same filters, without the empty ones.
 * @param {ReturnType<typeof filtersFrom>} filters
 */
export function apiQuery(filters) {
  return Object.fromEntries(KEYS.filter((key) => filters[key]).map((key) => [key, filters[key]]));
}
