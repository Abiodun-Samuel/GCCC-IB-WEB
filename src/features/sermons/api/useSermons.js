import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { apiRequest } from '@/lib/api/client';
import { nextPage } from '@/lib/api/queries';
import { apiQuery } from '../utils/sermonFilters';

/** Cache key part for sermons. */
export const SERMONS_KEY = ['sermons'];

/** The homepage's sermons: up to 4, featured ones first. None means the homepage shows no sermons. */
export const useSermonHighlights = () =>
  useQuery({
    queryKey: [...SERMONS_KEY, 'highlights'],
    queryFn: ({ signal }) => apiRequest('sermonHighlights', { signal }).then((body) => body.data),
    staleTime: 60_000,
  });

/** How many sermons a Home's row shows. */
const LATEST = 8;

/** The newest visible sermons, for the row on every Home (phase M): the first page's first eight. */
export const useLatestSermons = () =>
  useQuery({
    queryKey: [...SERMONS_KEY, 'latest'],
    queryFn: ({ signal }) => apiRequest('sermons', { query: { page: 1 }, signal }).then((body) => body.data.slice(0, LATEST)),
    staleTime: 5 * 60_000,
  });

/**
 * Visible sermons, newest first, 12 at a time; `fetchNextPage()` loads more.
 * @param {ReturnType<typeof import('../utils/sermonFilters').filtersFrom>} filters
 */
export function useSermons(filters) {
  const query = apiQuery(filters);
  return useInfiniteQuery({
    queryKey: [...SERMONS_KEY, 'list', query],
    queryFn: ({ pageParam, signal }) => apiRequest('sermons', { query: { ...query, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  });
}

/** Each playlist with its newest four, 6 playlists at a time. */
export const useSermonShelves = () =>
  useInfiniteQuery({
    queryKey: [...SERMONS_KEY, 'shelves'],
    queryFn: ({ pageParam, signal }) => apiRequest('sermonShelves', { query: { page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  });

/** Each day group with sermons (phase S), Sunday, Tuesday, then other days, with its count and newest four. */
export const useSermonDays = () =>
  useQuery({
    queryKey: [...SERMONS_KEY, 'days'],
    queryFn: ({ signal }) => apiRequest('sermonDays', { signal }).then((body) => body.data),
  });

/** The filters' choices: the playlists that show sermons (with counts) and the years. */
export const useSermonFilters = () =>
  useQuery({
    queryKey: [...SERMONS_KEY, 'filters'],
    queryFn: ({ signal }) => apiRequest('sermonFilters', { signal }).then((body) => body.data),
    staleTime: 5 * 60_000,
  });

/** A sermon's page, by its YouTube video ID. */
export const usePublicSermon = (videoId) =>
  useQuery({
    queryKey: [...SERMONS_KEY, 'public', videoId],
    queryFn: ({ signal }) => apiRequest('publicSermon', { params: { videoId }, signal }).then((body) => body.data),
  });

// Managing the sermons: admins and super admins.

const FETCH_KEY = [...SERMONS_KEY, 'fetch'];
const POLL_MS = 2000;

/** After this, a fetch still waiting or running has stalled (the API lets a new one start then too). */
const STALLED_MS = 15 * 60_000;

const isActive = (fetch) => fetch?.status === 'queued' || fetch?.status === 'running';

/** Whether a fetch is waiting or under way, and recent enough to still be followed. */
export const isFetching = (fetch, now = Date.now()) => isActive(fetch) && now - Date.parse(fetch.created_at) < STALLED_MS;

/** A fetch still waiting or running after 15 minutes: its run was stopped partway (ADR 0057). */
export const isStalled = (fetch, now = Date.now()) => isActive(fetch) && !isFetching(fetch, now);

/** Everything about sermons but the fetch itself: what a fetch or a change refreshes. */
const refreshLists = (queryClient) =>
  queryClient.invalidateQueries({ queryKey: SERMONS_KEY, predicate: (query) => query.queryKey[1] !== 'fetch' });

/**
 * Whether YouTube is set up, and the last fetch: followed every 2 seconds while
 * it runs; when it ends, the lists refresh with what it brought.
 */
export function useLatestFetch() {
  const queryClient = useQueryClient();
  const latest = useQuery({
    queryKey: FETCH_KEY,
    queryFn: ({ signal }) => apiRequest('latestSermonFetch', { signal }).then((body) => body.data),
    refetchInterval: (query) => (isFetching(query.state.data?.fetch) ? POLL_MS : false),
  });
  const running = isFetching(latest.data?.fetch);
  const wasRunning = useRef(running);
  useEffect(() => {
    if (wasRunning.current && !running) refreshLists(queryClient);
    wasRunning.current = running;
  }, [running, queryClient]);
  return latest;
}

/** Fetch now: queues a fetch (or answers with the one under way), and the panel follows it. */
export function useFetchSermons() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await apiRequest('fetchSermons')).data,
    onSuccess: (fetch) => {
      queryClient.setQueryData(FETCH_KEY, (old) => ({ configured: true, ...old, fetch }));
      // Done already (a queue that runs jobs at once): nothing to follow, so refresh now.
      if (!isFetching(fetch)) return refreshLists(queryClient);
      return undefined;
    },
  });
}

/**
 * Every sermon for admins, 25 a page.
 * @param {{ status?: string, group?: string, day?: string, search?: string, year?: string, month?: string, page?: number }} params
 */
export function useManagedSermons({ status, group, day, search, year, month, page } = {}) {
  const query = Object.fromEntries(Object.entries({ status, group, day, search, year, month, page }).filter(([, value]) => value));
  return useQuery({
    queryKey: [...SERMONS_KEY, 'managed', query],
    queryFn: ({ signal }) => apiRequest('managedSermons', { query, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Every one of the channel's playlists, 50 a page. */
export const useSermonGroups = (page = 1) =>
  useQuery({
    queryKey: [...SERMONS_KEY, 'groups', page],
    queryFn: ({ signal }) => apiRequest('sermonGroups', { query: { page }, signal }),
    placeholderData: keepPreviousData,
  });

/** Every playlist to choose from (the Playlist filter, moving sermons), by title, hidden ones marked; up to 200. */
export const useSermonGroupChoices = () =>
  useQuery({
    queryKey: [...SERMONS_KEY, 'groups', 'choices'],
    queryFn: ({ signal }) => apiRequest('sermonGroupChoices', { signal }).then((body) => body.data),
  });

/** Hides, shows, features or moves one sermon to a playlist or a day group: `{ id, changes: { hidden?, featured?, group?, day? } }`. */
export function useUpdateSermon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, changes }) => (await apiRequest('updateSermon', { params: { sermon: id }, body: changes })).data,
    onSuccess: () => refreshLists(queryClient),
  });
}

/** Hides, shows or moves up to 100 at once to a playlist or a day group: `{ ids, changes: { hidden?, group?, day? } }`. Resolves to how many. */
export function useUpdateSermons() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, changes }) => (await apiRequest('updateSermons', { body: { ids, ...changes } })).data.updated,
    onSuccess: () => refreshLists(queryClient),
  });
}

/** Hides or shows a playlist and its sermons: `{ id, hidden }`. */
export function useUpdateSermonGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, hidden }) => (await apiRequest('updateSermonGroup', { params: { sermonGroup: id }, body: { hidden } })).data,
    onSuccess: () => refreshLists(queryClient),
  });
}
