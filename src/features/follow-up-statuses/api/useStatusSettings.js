import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FOLLOW_UP_STATUSES_KEY } from '@/features/people';
import { apiRequest } from '@/lib/api/client';

/** Every change refreshes the statuses, so the whole app reads the new words. */
function useStatusesChanged() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: FOLLOW_UP_STATUSES_KEY });
}

/** Renames, describes and recolours a journey stage (`{ key, body }`). */
export const useSaveStage = () =>
  useMutation({
    mutationFn: async ({ key, body }) => (await apiRequest('updateJourneyStage', { params: { stage: key }, body })).data,
    onSuccess: useStatusesChanged(),
  });

/** Adds a stop reason (`{ body }`) or changes one (`{ id, body }`): its words, or retiring and restoring it (`active`). */
export const useSaveStopReason = () =>
  useMutation({
    mutationFn: async ({ id, body }) =>
      (await apiRequest(id ? 'updateStopReason' : 'createStopReason', { ...(id ? { params: { stopReason: id } } : {}), body })).data,
    onSuccess: useStatusesChanged(),
  });

/** Puts the stop reasons in a new order: every reason's id, first to last. */
export const useOrderStopReasons = () =>
  useMutation({
    mutationFn: (ids) => apiRequest('orderStopReasons', { body: { ids } }),
    onSuccess: useStatusesChanged(),
  });
