import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';

// Background work (ADR 0057): super admins. Both lists live under one key, so
// every change refreshes the whole page; they refresh every 30 seconds too.

export const BACKGROUND_WORK_KEY = ['background-work'];
const REFRESH = 30_000;

/** The scheduler, every scheduled task, the waiting work and how much failed (OpenAPI BackgroundWork). */
export const useBackgroundWork = () =>
  useQuery({
    queryKey: BACKGROUND_WORK_KEY,
    queryFn: ({ signal }) => apiRequest('backgroundWork', { signal }).then((body) => body.data),
    refetchInterval: REFRESH,
  });

/**
 * One page of failed work (`{ data, meta }`), newest first.
 * @param {number} page
 */
export const useFailedWork = (page) =>
  useQuery({
    queryKey: [...BACKGROUND_WORK_KEY, 'failed', page],
    queryFn: ({ signal }) => apiRequest('failedWork', { query: { page }, signal }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH,
  });

/** A change, then the page fetched again. */
function useBackgroundWorkChange(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: BACKGROUND_WORK_KEY }),
  });
}

/** Run now, by the task's key; send-waiting-emails sends the waiting work now. */
export const useRunScheduledTask = () =>
  useBackgroundWorkChange(async (task) => (await apiRequest('runScheduledTask', { params: { task } })).data);

/** Pause or Resume: `{ task, paused }`. */
export const usePauseScheduledTask = () =>
  useBackgroundWorkChange(
    async ({ task, paused }) => (await apiRequest('pauseScheduledTask', { params: { task }, body: { paused } })).data,
  );

/** Retry one piece of failed work (`{ id }`) or all of it (`{ all: true }`), answering how many. */
export const useRetryFailedWork = () =>
  useBackgroundWorkChange(async (which) => (await apiRequest('retryFailedWork', { body: which })).data.retried);

/** Delete one piece of failed work (`{ id }`) or all of it (`{ all: true }`), answering how many. */
export const useDeleteFailedWork = () =>
  useBackgroundWorkChange(async (which) => (await apiRequest('deleteFailedWork', { body: which })).data.deleted);
