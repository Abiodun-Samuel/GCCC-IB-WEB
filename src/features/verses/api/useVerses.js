import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

/** Cache key part for the verses. */
export const VERSES_KEY = ['verses'];

/** The verse of the day, the same for everyone; it changes at the church's midnight, so an hour old is fine. */
export const useVerseOfTheDay = () =>
  useQuery({
    queryKey: [...VERSES_KEY, 'today'],
    queryFn: ({ signal }) => apiRequest('verseOfTheDay', { signal }).then((body) => body.data),
    staleTime: 60 * 60_000,
  });

// Managing the verses: admins and super admins.

/**
 * The verses in their order, built in and the church's own, 50 a page.
 * @param {{ search: string, page: number }} filters
 */
export const useVerses = ({ search, page }) =>
  useQuery({
    queryKey: [...VERSES_KEY, 'list', { search, page }],
    queryFn: ({ signal }) => apiRequest('verses', { query: { ...(search ? { search } : {}), page }, signal }),
    placeholderData: keepPreviousData,
  });

/** The days a verse was chosen for, from today on, soonest first. */
export const useVersePins = () =>
  useQuery({
    queryKey: [...VERSES_KEY, 'pins'],
    queryFn: ({ signal }) => apiRequest('versePins', { signal }).then((body) => body.data),
  });

/** Every change refreshes the lists and the day's verse (a hidden or chosen verse may be today's). */
function useVersesChanged() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: VERSES_KEY });
}

/** Adds a verse (`{ body }`) or changes one (`{ id, body }`); a built-in one takes only `active`. */
export const useSaveVerse = () =>
  useMutation({
    mutationFn: async ({ id, body }) =>
      (await apiRequest(id ? 'updateVerse' : 'createVerse', { ...(id ? { params: { verse: id } } : {}), body })).data,
    onSuccess: useVersesChanged(),
  });

/** Deletes one of the church's own verses (by id), and the days it was chosen for. */
export const useDeleteVerse = () =>
  useMutation({
    mutationFn: (id) => apiRequest('deleteVerse', { params: { verse: id } }),
    onSuccess: useVersesChanged(),
  });

/** Chooses a verse for a day (`{ date, verseId }`), in place of any chosen before. */
export const usePinVerse = () =>
  useMutation({
    mutationFn: ({ date, verseId }) => apiRequest('pinVerse', { params: { date }, body: { verse_id: verseId } }),
    onSuccess: useVersesChanged(),
  });

/** Lets a day go back to the verses' turn (by date). */
export const useUnpinVerse = () =>
  useMutation({
    mutationFn: (date) => apiRequest('unpinVerse', { params: { date } }),
    onSuccess: useVersesChanged(),
  });
