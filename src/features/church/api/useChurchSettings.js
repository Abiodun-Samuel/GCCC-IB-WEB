import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meKey } from '@/app/session';
import { apiRequest } from '@/lib/api/client';
import { CHURCH_PROFILE_KEY } from './useChurchProfile';

const SETTINGS_KEY = ['church', 'settings'];

/** Your church's settings (`{ name, country_code, timezone, city, sign_off_name, … }`). */
export const useChurchSettings = () =>
  useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: ({ signal }) => apiRequest('churchSettings', { signal }).then((body) => body.data),
  });

/**
 * Shows the church the API returned (after a save or a logo change) and
 * refreshes the signed-in church, whose name and logo the header shows.
 */
export function useChurchSettingsChanged() {
  const queryClient = useQueryClient();
  return (settings) => {
    queryClient.setQueryData(SETTINGS_KEY, settings);
    queryClient.invalidateQueries({ queryKey: meKey() });
    queryClient.invalidateQueries({ queryKey: CHURCH_PROFILE_KEY });
  };
}

/** Saves the city, sign-off, contact details and social links (admin). */
export function useUpdateChurchSettings() {
  return useMutation({
    mutationFn: async (body) => (await apiRequest('updateChurchSettings', { body })).data,
    onSuccess: useChurchSettingsChanged(),
  });
}
