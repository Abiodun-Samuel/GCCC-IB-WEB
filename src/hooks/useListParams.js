import { useState } from 'react';
import { useSearchParams } from 'react-router';

/** A filter left at its first choice: nothing is sent for it. */
export const ALL = 'all';

/** A filter's choices with "all" first, named `label`. */
export const withAll = (label, options) => [{ value: ALL, label }, ...options];

/**
 * A list's state (First timers, Members, Birthdays). Filters, sort and page live
 * in the URL, so links (Home's "See all", the bell) and the back button keep
 * them; the search term doesn't, so a searched name or phone never lands in
 * the address bar or browser history.
 * @param {(read: (key: string, fallback: string) => string) => object} toState the list's own filters, read from the URL
 * @returns {{ state: object, set: (key: string) => (value: string | null) => void, searchFor: (term: string) => void }}
 */
export function useListParams(toState) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const read = (key, fallback) => params.get(key) || fallback;
  const state = { search, ...toState(read), page: Number(read('page', '1')) || 1 };

  /** Sets one value; any change but the page starts again from page 1. */
  const set = (key) => (value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === '' || value === ALL || value === null) next.delete(key);
        else next.set(key, String(value));
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: true },
    );

  /** A new search starts again from page 1. */
  const searchFor = (term) => {
    setSearch(term);
    set('page')(null);
  };

  return { state, set, searchFor };
}
