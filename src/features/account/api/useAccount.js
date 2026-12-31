import { useMutation, useQueryClient } from '@tanstack/react-query';
import { meKey } from '@/app/session';
import { apiRequest } from '@/lib/api/client';
import { squareImage } from '@/lib/files/squareImage';

/** Saves your own details (My profile, 2D item 1); the session's account updates with the answer. */
export function useUpdateMe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body) => (await apiRequest('updateMe', { body })).data,
    onSuccess: (me) => queryClient.setQueryData(meKey(), me),
  });
}

/**
 * Changes your password (`{ current_password, password, password_confirmation }`).
 * The API then signs the account out everywhere.
 */
export const useChangePassword = () => useMutation({ mutationFn: (body) => apiRequest('changePassword', { body }) });

/**
 * Your photo (2C item 19): `upload(file)` redraws it as a 256px square in the
 * browser, then sends it; `remove()` takes it away. Either way the session's
 * account updates with the answer, so the header shows it at once.
 */
export function useAvatar() {
  const queryClient = useQueryClient();
  const remember = (me) => queryClient.setQueryData(meKey(), me);

  const upload = useMutation({
    mutationFn: async (file) => {
      const body = new FormData();
      body.append('avatar', await squareImage(file));
      return (await apiRequest('uploadAvatar', { body })).data;
    },
    onSuccess: remember,
  });
  const remove = useMutation({
    mutationFn: async () => (await apiRequest('removeAvatar')).data,
    onSuccess: remember,
  });

  return { upload, remove };
}
