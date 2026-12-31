import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDownload, apiRequest } from '@/lib/api/client';
import { saveFile } from '@/lib/files/saveFile';

/** Cache key part for events. */
export const EVENTS_KEY = ['events'];

/**
 * One page of events as cards (`{ data, meta }`, 12 a page).
 * @param {{ when?: 'current' | 'upcoming' | 'ongoing' | 'past' | 'all', search?: string, status?: 'all' | 'published' | 'draft', page?: number }} params
 */
export function useEvents({ when, search, status, page } = {}) {
  const query = { when, search: search || undefined, status, page };
  return useQuery({
    queryKey: [...EVENTS_KEY, 'list', query],
    queryFn: ({ signal }) => apiRequest('events', { query, signal }),
    placeholderData: keepPreviousData,
  });
}

/**
 * The event's card from a list already loaded (Events, Home's events), or
 * null: enough for its page to draw its own title, labels, buttons and facts
 * while the event itself loads. Read once, as the page opens.
 * @param {string} id
 */
export function useCachedEventCard(id) {
  const queryClient = useQueryClient();
  const loaded = queryClient.getQueriesData({ queryKey: [...EVENTS_KEY, 'list'] });
  for (const [, page] of loaded) {
    const card = page?.data?.find((event) => event.id === id);
    if (card) return card;
  }
  return null;
}

/** One event in full. `enabled: false` waits (a new event has none yet). */
export const useEvent = (id, { enabled = true } = {}) =>
  useQuery({
    enabled,
    queryKey: [...EVENTS_KEY, 'detail', id],
    queryFn: ({ signal }) => apiRequest('event', { params: { event: id }, signal }).then((body) => body.data),
  });

/** A published event's page, by its link (no sign-in; a signed-in reader's token says whether they registered). */
export const usePublicEvent = (slug) =>
  useQuery({
    queryKey: [...EVENTS_KEY, 'public', slug],
    queryFn: ({ signal }) => apiRequest('publicEvent', { params: { eventSlug: slug }, signal }).then((body) => body.data),
  });

/** The featured events not yet over, for the homepage. */
export const useFeaturedEvents = () =>
  useQuery({
    queryKey: [...EVENTS_KEY, 'featured'],
    queryFn: ({ signal }) => apiRequest('featuredEvents', { query: { featured: 1 }, signal }).then((body) => body.data),
    staleTime: 60_000,
  });

/** Creates an event, or saves one (`id`). Resolves to the event. */
export function useSaveEvent(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) =>
      (await (id ? apiRequest('updateEvent', { params: { event: id }, body }) : apiRequest('createEvent', { body }))).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EVENTS_KEY }),
  });
}

/** Deletes an event with its pictures and registrations. */
export function useDeleteEvent(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest('deleteEvent', { params: { event: id } }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: [...EVENTS_KEY, 'detail', id] });
      return queryClient.invalidateQueries({ queryKey: [...EVENTS_KEY, 'list'] });
    },
  });
}

/** An event's pictures: add one (a File), make one the cover, delete one (by id). The event refreshes after each. */
export function useEventImages(id) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: EVENTS_KEY });
  const params = (image) => ({ event: id, image });
  return {
    upload: useMutation({
      mutationFn: async (file) => {
        const form = new FormData();
        form.append('image', file);
        return (await apiRequest('uploadEventImage', { params: { event: id }, body: form })).data;
      },
      onSuccess: refresh,
    }),
    makeCover: useMutation({ mutationFn: (image) => apiRequest('makeEventImageCover', { params: params(image) }), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (image) => apiRequest('deleteEventImage', { params: params(image) }), onSuccess: refresh }),
  };
}

/**
 * Adds the pictures chosen before an event's first save (phase Q item 6), one
 * at a time and in order, so the first is its cover. One refused doesn't stop
 * the rest. Resolves to those not added: `[{ name, error }]`.
 */
export function useAddChosenPictures() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, files }) => {
      const failed = [];
      for (const file of files) {
        const form = new FormData();
        form.append('image', file);
        try {
          // In turn, not together: the server makes the first picture an event gets its cover.
          await apiRequest('uploadEventImage', { params: { event: eventId }, body: form });
        } catch (error) {
          failed.push({ name: file.name, error });
        }
      }
      return failed;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: EVENTS_KEY }),
  });
}

/** A signed-in person registers (`{ answers }`) or cancels. The event and the lists refresh. */
export function useMyRegistration(id) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: EVENTS_KEY });
  return {
    register: useMutation({ mutationFn: (body) => apiRequest('registerMyself', { params: { event: id }, body }), onSuccess: refresh }),
    cancel: useMutation({ mutationFn: () => apiRequest('cancelMyRegistration', { params: { event: id } }), onSuccess: refresh }),
  };
}

/** A visitor registers by the event's link: `{ first_name, last_name, phone, email, answers, website }`. */
export const useRegisterVisitor = (slug) =>
  useMutation({ mutationFn: (body) => apiRequest('registerForEvent', { params: { eventSlug: slug }, body }) });

/**
 * One page of an event's registrations (admins), always a POST so a searched
 * name or phone never goes in a URL.
 * @param {string} id
 * @param {{ search?: string, page?: number }} params
 */
export function useRegistrations(id, { search, page } = {}) {
  return useQuery({
    queryKey: [...EVENTS_KEY, 'registrations', id, { search, page }],
    queryFn: ({ signal }) =>
      apiRequest('searchEventRegistrations', { params: { event: id }, body: { search: search || undefined, page }, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Removes a registration (admins). */
export function useRemoveRegistration(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (registration) => apiRequest('removeEventRegistration', { params: { event: id, registration } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EVENTS_KEY }),
  });
}

/**
 * One page of the emails sent to everyone registered (admins, phase P), with
 * how many addresses a new one would go to (`meta.would_go_to`).
 * @param {string} id
 * @param {{ page?: number }} params
 */
export const useEventEmails = (id, { page } = {}) =>
  useQuery({
    queryKey: [...EVENTS_KEY, 'emails', id, { page }],
    queryFn: ({ signal }) => apiRequest('eventEmails', { params: { event: id }, query: { page }, signal }),
    placeholderData: keepPreviousData,
  });

/** Emails everyone registered: `{ subject, body_html }`. Resolves to the email. */
export function useEmailRegistered(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await apiRequest('emailRegistered', { params: { event: id }, body })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...EVENTS_KEY, 'emails', id] }),
  });
}

/** Downloads every registration as a spreadsheet (admins), named for the event. */
export const useExportRegistrations = (id, title) =>
  useMutation({
    mutationFn: async () =>
      saveFile(await apiDownload('exportEventRegistrations', { params: { event: id } }), `Registrations ${title}.xlsx`),
  });
