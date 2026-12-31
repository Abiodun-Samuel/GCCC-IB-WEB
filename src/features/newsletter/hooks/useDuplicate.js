import { useNavigate } from 'react-router';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDuplicateNewsletter } from '../api/useNewsletters';
import { newsletterPath } from '../utils/paths';

/** Starts a new draft from a newsletter, and opens it. */
export function useDuplicate() {
  const navigate = useNavigate();
  const toast = useToast();
  const duplicate = useDuplicateNewsletter();

  return {
    isPending: duplicate.isPending,
    start: (id) =>
      duplicate.mutate(id, {
        onSuccess: (draft) => {
          toast.success('Copied to a new draft');
          navigate(newsletterPath(draft.id));
        },
        onError: (error) => toast.error(errorMessage(error)),
      }),
  };
}
