import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/Toast/Toast';
import { joinLinkQuery } from '../api/useJoinRequests';

const FAILED = 'We couldn’t copy the join link. Open Join requests to copy it there.';
const NO_LINK = 'There’s no join link yet. An admin can create one in Join requests.';

/**
 * Copies the church's join link from anywhere (the header's + New menu).
 * `prefetch` loads the link early (when the menu opens). `copy` then writes
 * the loaded link straight from the click, with nothing awaited first, as
 * Safari requires; it fetches only if the link never loaded. A church with no
 * link, a link that can't load, or a browser without a clipboard (plain http)
 * gets a toast.
 * @returns {{ prefetch: () => void, copy: () => Promise<void> }}
 */
export function useCopyJoinLink() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const query = joinLinkQuery();

  return {
    prefetch: () => {
      queryClient.prefetchQuery(query);
    },
    copy: async () => {
      try {
        const link = queryClient.getQueryData(query.queryKey) ?? (await queryClient.fetchQuery(query));
        if (!link?.url) {
          toast.error(NO_LINK);
          return;
        }
        await navigator.clipboard.writeText(link.url);
        toast.success('Join link copied');
      } catch {
        toast.error(FAILED);
      }
    },
  };
}
