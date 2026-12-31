import { describe, expect, test } from 'vitest';
import { apiQuery, filtersFrom, isFiltered, NO_FILTERS } from './sermonFilters';

describe('the sermons’ filters in the address', () => {
  test('reads a playlist, words, a year and a month', () => {
    expect(filtersFrom(new URLSearchParams('group=01JSRMNGRPHSTS000000000001&search=grace&year=2026&month=3'))).toEqual({
      group: '01JSRMNGRPHSTS000000000001',
      search: 'grace',
      day: '',
      year: '2026',
      month: '3',
      all: false,
    });
  });

  test('reads a day group, and drops one it doesn’t know (phase S)', () => {
    expect(filtersFrom(new URLSearchParams('day=tuesday'))).toEqual({ ...NO_FILTERS, day: 'tuesday' });
    expect(filtersFrom(new URLSearchParams('day=friday'))).toEqual(NO_FILTERS);
    expect(filtersFrom(new URLSearchParams('day=Sunday'))).toEqual(NO_FILTERS);
    expect(isFiltered({ ...NO_FILTERS, day: 'other' })).toBe(true);
    expect(apiQuery({ ...NO_FILTERS, day: 'tuesday' })).toEqual({ day: 'tuesday' });
  });

  test('drops a month without a year, and what isn’t a year or a month', () => {
    expect(filtersFrom(new URLSearchParams('month=3'))).toEqual(NO_FILTERS);
    expect(filtersFrom(new URLSearchParams('year=soon&month=13'))).toEqual(NO_FILTERS);
    expect(filtersFrom(new URLSearchParams('year=2026&month=13'))).toEqual({ ...NO_FILTERS, year: '2026' });
  });

  test('“every sermon” is a filter too', () => {
    expect(filtersFrom(new URLSearchParams('show=all'))).toEqual({ ...NO_FILTERS, all: true });
    expect(isFiltered(NO_FILTERS)).toBe(false);
    expect(isFiltered({ ...NO_FILTERS, all: true })).toBe(true);
    expect(isFiltered({ ...NO_FILTERS, search: 'grace' })).toBe(true);
  });

  test('asks the API for only what is set', () => {
    const filters = { ...NO_FILTERS, search: 'grace', year: '2026' };
    expect(apiQuery(filters)).toEqual({ search: 'grace', year: '2026' });
    expect(apiQuery({ ...NO_FILTERS, all: true })).toEqual({});
  });
});

describe('a link the API would refuse falls back to the library', () => {
  test('a playlist that isn’t an ID, a year before YouTube, and words past 100 letters', () => {
    expect(filtersFrom(new URLSearchParams('group=nonsense'))).toEqual(NO_FILTERS);
    expect(filtersFrom(new URLSearchParams('group=none')).group).toBe('none');
    expect(filtersFrom(new URLSearchParams('group=01JSRMNGRPHSTS000000000001')).group).toBe('01JSRMNGRPHSTS000000000001');
    expect(filtersFrom(new URLSearchParams('year=1999&month=3'))).toEqual(NO_FILTERS);
    expect(filtersFrom(new URLSearchParams(`search=${'a'.repeat(120)}`)).search).toHaveLength(100);
  });
});
